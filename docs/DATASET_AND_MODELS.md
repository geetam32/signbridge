# Dataset & Model Requirements

## Scientific Honesty Policy
SignBridge AI **never** fabricates datasets, trained model weights, accuracy scores, or unverified sign language videos.

## Training Data Organization
Place reviewed ASL video clips (e.g., WLASL / MS-ASL) in:
```text
ml/datasets/raw/<ASL_GLOSS>/<signer_id>_<clip_id>.mp4
```
Example:
```text
ml/datasets/raw/WATER/signer01_001.mp4
ml/datasets/raw/WATER/signer02_001.mp4
ml/datasets/raw/UNKNOWN/signer01_random01.mp4
```

## Extracting Landmarks & Training
1. Extract normalized 126-D hand landmarks:
   ```bash
   python ml/datasets/collect_landmarks.py
   ```
2. Train & evaluate using strict signer-grouped splitting (`GroupShuffleSplit` by `signer_id` to prevent data leakage):
   ```bash
   python ml/training/train_classifier.py
   ```
3. Copy `ml/exports/asl_sign_classifier.onnx` and `ml/exports/model_metadata.json` to `frontend/public/models/`.

## Evaluation Targets
- Isolated-sign macro F1-score target: >= 85%
- Unknown-sign rejection target: >= 90%
- Median inference latency target: < 1000 ms after sign completion
