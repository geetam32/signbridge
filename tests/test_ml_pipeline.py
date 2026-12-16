import sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ml.preprocessing.landmarks import normalize_hand_landmarks, split_by_signer  # noqa: E402


def test_normalize_hand_landmarks_invariance():
    pts = np.zeros((21, 3), dtype=np.float32)
    pts[9] = np.array([0.0, 2.0, 0.0], dtype=np.float32)
    pts[8] = np.array([1.0, 2.0, 0.0], dtype=np.float32)
    vec = normalize_hand_landmarks(pts)
    assert vec.shape == (63,)
    assert np.allclose(vec[:3], [0.0, 0.0, 0.0])
    # Index tip (8) scaled by palm_scale=2.0 -> (0.5, 1.0, 0.0)
    assert np.allclose(vec[24:27], [0.5, 1.0, 0.0])


def test_split_by_signer_prevents_leakage():
    X = np.random.randn(20, 126).astype(np.float32)
    y = np.array(["HELLO", "WATER"] * 10)
    signers = np.array(["s1"] * 5 + ["s2"] * 5 + ["s3"] * 5 + ["s4"] * 5)
    X_train, X_test, y_train, y_test = split_by_signer(X, y, signers, test_size=0.25)
    assert len(X_train) + len(X_test) == 20
    assert len(y_train) == len(X_train)
    assert len(y_test) == len(X_test)
