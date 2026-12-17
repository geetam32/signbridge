"""
Train, evaluate, and export SignBridge AI ASL classifier to ONNX.

Usage:
  1. Place real extracted landmarks in ml/datasets/processed/landmarks.npz
     with keys: X (N, 126), y (N,), signer_ids (N,)
  2. Run: python ml/training/train_classifier.py
  3. To test the pipeline end-to-end without real video data (explicitly labeled synthetic):
     python ml/training/train_classifier.py --demo-synthetic
"""
import argparse
import json
import time
from pathlib import Path
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import LabelEncoder

from ml.preprocessing.landmarks import split_by_signer

STARTER_CLASSES = [
    "HELLO", "THANK_YOU", "PLEASE", "SORRY", "I", "YOU", "YES", "NO",
    "WANT", "NEED", "WATER", "FOOD", "HELP", "DOCTOR", "PAIN", "NAME",
    "WHAT", "WHERE", "SCHOOL", "BOOK", "STOP", "IDLE", "UNKNOWN",
]


def generate_synthetic_debug_dataset(n_signers: int = 6, samples_per_class: int = 12):
    """Generates synthetic separable vectors ONLY for pipeline smoke testing."""
    rng = np.random.default_rng(42)
    X_list, y_list, signer_list = [], [], []
    class_centers = rng.normal(0, 1.0, size=(len(STARTER_CLASSES), 126)).astype(np.float32)

    for signer_idx in range(n_signers):
        signer_bias = rng.normal(0, 0.08, size=126).astype(np.float32)
        for cls_idx, label in enumerate(STARTER_CLASSES):
            for _ in range(samples_per_class):
                noise = rng.normal(0, 0.25, size=126).astype(np.float32)
                X_list.append(class_centers[cls_idx] + signer_bias + noise)
                y_list.append(label)
                signer_list.append(f"signer_{signer_idx}")

    return np.array(X_list, dtype=np.float32), np.array(y_list), np.array(signer_list)


def main() -> None:
    parser = argparse.ArgumentParser(description="Train SignBridge AI ASL Classifier")
    parser.add_argument("--dataset", type=Path, default=Path("ml/datasets/processed/landmarks.npz"))
    parser.add_argument("--export-dir", type=Path, default=Path("ml/exports"))
    parser.add_argument("--demo-synthetic", action="store_true", help="Run pipeline with synthetic debug data")
    args = parser.parse_args()

    if args.demo_synthetic:
        print("[WARNING] Running with --demo-synthetic data. Metrics do NOT reflect real ASL performance.")
        X, y_raw, signer_ids = generate_synthetic_debug_dataset()
        data_origin = "synthetic-pipeline-test"
    else:
        if not args.dataset.exists():
            raise FileNotFoundError(
                f"Dataset not found at {args.dataset}. Run collect_landmarks.py or pass --demo-synthetic."
            )
        data = np.load(args.dataset, allow_pickle=False)
        X, y_raw, signer_ids = data["X"], data["y"], data["signer_ids"]
        data_origin = str(args.dataset)

    encoder = LabelEncoder()
    y = encoder.fit_transform(y_raw)
    labels = list(encoder.classes_)

    X_train, X_test, y_train, y_test = split_by_signer(X, y, signer_ids)

    clf = MLPClassifier(
        hidden_layer_sizes=(128, 64),
        activation="relu",
        max_iter=300,
        early_stopping=True,
        random_state=42,
    )
    clf.fit(X_train, y_train)

    latencies = []
    preds = []
    for row in X_test:
        t0 = time.perf_counter()
        preds.append(clf.predict(row.reshape(1, -1))[0])
        latencies.append((time.perf_counter() - t0) * 1000.0)
    y_pred = np.array(preds)

    acc = float(accuracy_score(y_test, y_pred))
    prec = float(precision_score(y_test, y_pred, average="macro", zero_division=0))
    rec = float(recall_score(y_test, y_pred, average="macro", zero_division=0))
    f1 = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
    cm = confusion_matrix(y_test, y_pred).tolist()
    median_ms = float(np.median(latencies))

    unknown_rejection_rate = None
    if "UNKNOWN" in labels:
        unk_idx = labels.index("UNKNOWN")
        unk_mask = y_test == unk_idx
        if unk_mask.any():
            unknown_rejection_rate = float(np.mean(y_pred[unk_mask] == unk_idx))

    print(f"Accuracy: {acc:.4f} | Macro F1: {f1:.4f} | Median Latency: {median_ms:.3f} ms")
    print(classification_report(y_test, y_pred, target_names=labels, zero_division=0))

    args.export_dir.mkdir(parents=True, exist_ok=True)
    metadata = {
        "labels": labels,
        "feature_dim": int(X.shape[1]),
        "data_origin": data_origin,
        "metrics": {
            "accuracy": round(acc, 4),
            "precision_macro": round(prec, 4),
            "recall_macro": round(rec, 4),
            "f1_macro": round(f1, 4),
            "unknown_rejection_rate": unknown_rejection_rate,
            "median_inference_ms": round(median_ms, 4),
        },
        "confusion_matrix": cm,
    }

    (args.export_dir / "model_metadata.json").write_text(json.dumps(metadata, indent=2))

    try:
        from skl2onnx import convert_sklearn
        from skl2onnx.common.data_types import FloatTensorType

        initial_type = [("float_input", FloatTensorType([None, X.shape[1]]))]
        onnx_model = convert_sklearn(clf, initial_types=initial_type, options={"zipmap": False})
        with open(args.export_dir / "asl_sign_classifier.onnx", "wb") as f:
            f.write(onnx_model.SerializeToString())
        print(f"Exported ONNX model to {args.export_dir / 'asl_sign_classifier.onnx'}")
    except ImportError:
        print("skl2onnx not installed; skipped ONNX binary export (metadata JSON still written).")


if __name__ == "__main__":
    main()
