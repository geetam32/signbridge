"""Landmark normalization, sequence pooling, and signer-grouped dataset splitting."""
from typing import Tuple
import numpy as np
from sklearn.model_selection import GroupShuffleSplit


def normalize_hand_landmarks(landmarks: np.ndarray) -> np.ndarray:
    """
    Normalize a (21, 3) hand landmark array relative to wrist (0) and palm scale (0 -> 9).
    Returns a flattened 63-D float32 vector.
    """
    if landmarks.shape != (21, 3):
        raise ValueError(f"Expected shape (21, 3), got {landmarks.shape}")

    wrist = landmarks[0]
    middle_mcp = landmarks[9]
    palm_scale = float(np.linalg.norm(middle_mcp - wrist))
    if palm_scale < 1e-6:
        palm_scale = 1.0

    normalized = (landmarks - wrist) / palm_scale
    return normalized.reshape(-1).astype(np.float32)


def combine_two_hands(left_hand: np.ndarray | None, right_hand: np.ndarray | None) -> np.ndarray:
    """Combine left and right normalized hand vectors into a 126-D feature vector."""
    left_vec = (
        normalize_hand_landmarks(left_hand)
        if left_hand is not None
        else np.zeros(63, dtype=np.float32)
    )
    right_vec = (
        normalize_hand_landmarks(right_hand)
        if right_hand is not None
        else np.zeros(63, dtype=np.float32)
    )
    return np.concatenate([left_vec, right_vec], axis=0)


def pool_temporal_sequence(sequence: np.ndarray) -> np.ndarray:
    """Pool (T, 126) sequence into a fixed 126-D mean representation for MLP/ONNX inference."""
    if sequence.ndim != 2 or sequence.shape[1] != 126:
        raise ValueError(f"Expected (T, 126), got {sequence.shape}")
    return np.mean(sequence, axis=0).astype(np.float32)


def validate_dataset(X: np.ndarray, y: np.ndarray, signer_ids: np.ndarray) -> None:
    if len(X) == 0 or len(X) != len(y) or len(X) != len(signer_ids):
        raise ValueError("Dataset arrays X, y, and signer_ids must be non-empty and equal length.")
    if np.isnan(X).any() or np.isinf(X).any():
        raise ValueError("Dataset contains NaN or Inf values.")
    if len(np.unique(signer_ids)) < 2:
        raise ValueError("At least 2 distinct signer_ids are required to prevent data leakage.")


def split_by_signer(
    X: np.ndarray,
    y: np.ndarray,
    signer_ids: np.ndarray,
    test_size: float = 0.25,
    random_state: int = 42,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Split dataset strictly by signer_id so no signer appears in both train and test."""
    validate_dataset(X, y, signer_ids)
    splitter = GroupShuffleSplit(n_splits=1, test_size=test_size, random_state=random_state)
    train_idx, test_idx = next(splitter.split(X, y, groups=signer_ids))
    return X[train_idx], X[test_idx], y[train_idx], y[test_idx]
