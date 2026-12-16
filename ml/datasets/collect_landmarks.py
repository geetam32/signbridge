"""
Dataset collection & video-to-landmark extraction utility.
Reads reviewed ISL videos organized as:
  ml/datasets/raw/<SIGN_GLOSS>/<signer_id>_<clip>.mp4
and writes normalized 126-D features to ml/datasets/processed/landmarks.npz.
"""
from pathlib import Path
import argparse
import numpy as np


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract MediaPipe hand landmarks from reviewed ISL videos.")
    parser.add_argument("--raw-dir", type=Path, default=Path("ml/datasets/raw"))
    parser.add_argument("--out-file", type=Path, default=Path("ml/datasets/processed/landmarks.npz"))
    args = parser.parse_args()

    if not args.raw_dir.exists():
        print(f"Raw dataset directory {args.raw_dir} does not exist yet.")
        print("Organize reviewed ISL videos as ml/datasets/raw/<GLOSS>/<signer_id>_<clip>.mp4")
        return

    try:
        import cv2
        import mediapipe as mp
    except ImportError:
        print("Install opencv-python and mediapipe to extract landmarks from video files.")
        return

    from ml.preprocessing.landmarks import combine_two_hands, pool_temporal_sequence

    mp_hands = mp.solutions.hands.Hands(
        static_image_mode=False,
        max_num_hands=2,
        min_detection_confidence=0.55,
    )

    X_list, y_list, signer_list = [], [], []
    for gloss_dir in sorted(args.raw_dir.iterdir()):
        if not gloss_dir.is_dir():
            continue
        gloss = gloss_dir.name.upper()
        for video_path in sorted(gloss_dir.glob("*.mp4")):
            signer_id = video_path.stem.split("_")[0]
            cap = cv2.VideoCapture(str(video_path))
            frames = []
            while cap.isOpened():
                ok, frame = cap.read()
                if not ok:
                    break
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                res = mp_hands.process(rgb)
                left_lm, right_lm = None, None
                if res.multi_hand_landmarks and res.multi_handedness:
                    for lm, hand in zip(res.multi_hand_landmarks, res.multi_handedness):
                        arr = np.array([[p.x, p.y, p.z] for p in lm.landmark], dtype=np.float32)
                        if hand.classification[0].label == "Left":
                            left_lm = arr
                        else:
                            right_lm = arr
                if left_lm is not None or right_lm is not None:
                    frames.append(combine_two_hands(left_lm, right_lm))
            cap.release()
            if frames:
                X_list.append(pool_temporal_sequence(np.stack(frames)))
                y_list.append(gloss)
                signer_list.append(signer_id)

    if not X_list:
        print("No valid hand landmark clips extracted.")
        return

    args.out_file.parent.mkdir(parents=True, exist_ok=True)
    np.savez(
        args.out_file,
        X=np.array(X_list, dtype=np.float32),
        y=np.array(y_list),
        signer_ids=np.array(signer_list),
    )
    print(f"Saved {len(X_list)} clips to {args.out_file}")


if __name__ == "__main__":
    main()
