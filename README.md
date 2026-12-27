<div align="center">

# 🧙‍♂️ Elemental Wizard

### A magical game controlled entirely by your hands.

**No controller. No mouse. No backend server.**

<div align="center">
  <img
    src="docs/images/game-showcase.gif"
    width="850"
    alt="Elemental Wizard Gameplay Showcase"
  />
</div>

Open the game · Allow camera access · Cast fireballs, lightning, and storms using hand gestures.

![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Hand%20Landmarker-0F9D58)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Python](https://img.shields.io/badge/Python-Model%20Training-3776AB?logo=python&logoColor=white)
![Computer Vision](https://img.shields.io/badge/Computer%20Vision-Browser--Based-orange)

**5 Worlds · 50 Levels · 5 Bosses · 12 Spells · 9 Hand Gestures**

[![Play Elemental Wizard](https://img.shields.io/badge/🎮_PLAY_NOW-Elemental_Wizard-8A2BE2?style=for-the-badge)](https://rana369-tarek.github.io/Elemental-Wizard/)

[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/rana369-tarek/elemental-wizard?utm_source=readme&utm_medium=badge)
</div>

---

## 📑 Table of Contents

1. [Project Overview](#-project-overview)
2. [The Game](#-the-game)
3. [Computer Vision Pipeline](#-computer-vision-pipeline)
4. [Machine Learning Workflow](#-machine-learning-workflow)
5. [Results and Evaluation](#-results-and-evaluation)
6. [Project Architecture](#-project-architecture)
7. [Installation and Usage](#-installation-and-usage)
8. [Frequently Asked Questions](#-frequently-asked-questions)
9. [Limitations](#-limitations)
10. [Acknowledgments](#-acknowledgments)

---

## 🎯 Project Overview

**Elemental Wizard** is a browser-based interactive game that transforms an ordinary webcam into a gesture-based controller.

The camera captures the player's hand movements, the Computer Vision system interprets hand poses and movements, and the game translates them into magical spells.

| Question | Answer |
|---|---|
| What does the system detect? | 21 hand landmarks per hand, supporting up to two hands. |
| What does the trained model recognize? | 9 distinct hand gestures. |
| Where does Computer Vision run? | Locally inside the player's browser. |
| Is video sent to a server? | No. Camera frames are processed locally. |
| What is Python used for? | Dataset exploration, preprocessing, feature engineering, model training, evaluation, and export. |

### Design Philosophy

Rather than rebuilding hand detection from scratch, the project uses Google's MediaPipe Hand Landmarker for landmark detection.

The custom-built component focuses on two things:

- **Gesture Recognition:** Learning to distinguish hand poses using a model trained on our collected dataset.
- **Temporal Gesture Interpretation:** Understanding movements and gesture sequences through explicit, testable logic.

This separation keeps the system lightweight, explainable, and suitable for browser-based execution.

### 🧠 Project Mindmap

The following mindmap provides a high-level overview of the project's main components.

```mermaid
mindmap
  root((Elemental Wizard))
    Computer Vision
      MediaPipe
      Hand Landmarks
      Feature Extraction
    Machine Learning
      Dataset
      Preprocessing
      MLP Training
      Evaluation
    Gesture Recognition
      9 Gestures
      Temporal Engine
      Rule Based Fallback
    Game
      5 Worlds
      50 Levels
      5 Bosses
    Spell System
      12 Spells
      Mana System
      Boss Rewards
```

---

## 🎮 The Game

You are a wizard facing approaching ghosts. Cast spells using hand gestures, avoid incoming projectiles, and manage your mana.

Mana regenerates over time, while powerful spells consume more energy.

### Game Content

- **5 Worlds**, each with its own environment, visual identity, enemies, and boss:
  - Whispering Woods
  - Celestial Spire
  - Arcane Library
  - Obelisk Sands
  - Ember Caverns
- **50 Levels:** 10 levels per world, with a boss battle at the end of each world.
- **Boss Rewards:** Defeating a boss permanently unlocks a new spell.
- **Training Grounds:** A mouse-controlled practice mode for players without camera access.
- **Interactive How to Play Guide:** Animated spell instructions and an on-screen hand skeleton with colored indicators.
- **Audio:** Sound effects and background music powered by Web Audio, with a mute control.

###  Spells and Gestures

| Spell | Gesture / Movement | Activation Condition | Mana |
|---     |---|---|---:|
| 🔥 **Fireball** | Make a fist, then open and push your hand forward. | Hold a fist for > 0.1s, then open within 0.75s. | 10 |
| 🛡️ **Arcane Shield** | Hold an open palm. | Maintain the pose for 1 second. | 0 |
| ⚡ **Chain Lightning** | Raise your index and middle fingers. | Hold for 0.16s. | 14 |
| ❄️ **Frost Nova** | Bring both hands together, then move them apart. | Distance changes from < 0.2 to > 0.4 of screen width within 0.9s. | 30 |
| ☄️ **Meteor Storm** | Draw a circle with your index finger. | A nearly complete circular path (> 300°) within 1.6s. | Full charge |
| 🌀 **Void Rift** | Pinch your thumb and index finger. | Hold for 0.38s. | 28 |
| 💚 **Healing Light** | Give a thumbs-up. | Hold for 0.52s; restores 30 health. | 35 |
| 🏹 **Spirit Arrows** 🎁 | Make the horns gesture. | Hold for 0.25s; launches 5 guided arrows. | 14 |
| ⏳ **Time Warp** 🎁 | Bring two fists close together. | Hold for 0.45s; slows enemies for 6s. | 35 |
| 💨 **Wind Gust** 🎁 | Quickly swipe an open palm horizontally. | Hand speed > 1500 pixels/s. | 8 |
| 🌪️ **Sand Tornado** 🎁 | Make the Shaka gesture. | Hold for 0.3s. | 30 |
| 🌋 **Quake** 🎁 | Perform a downward fist movement. | Downward speed > 1500 pixels/s. | 25 |

🎁 **Boss rewards:**

- Spirit Arrows — World 1
- Time Warp — World 2
- Wind Gust — World 3
- Sand Tornado — World 4
- Quake — World 5

The activation thresholds and mana costs are defined in `src/cv/engine.ts` and `src/game/spells.ts`.

---

## 👁️ Computer Vision Pipeline

The real-time Computer Vision pipeline processes camera frames locally inside the browser.

Each new camera frame passes through several stages before the game decides whether a spell should be activated.

### Real-Time Processing Flow

```mermaid
flowchart LR
    A["Webcam Input"] --> B["MediaPipe<br/>21 Hand Landmarks"]
    B --> C["Feature Extraction<br/>61 Features"]
    C --> D["Pose Classification<br/>Exported MLP"]
    D --> E["Temporal Gesture Engine"]
    E --> F["Spell Recognition"]
    F --> G["Game Interaction"]

    style A fill:#172554,stroke:#60A5FA,color:#fff
    style B fill:#172554,stroke:#60A5FA,color:#fff
    style C fill:#172554,stroke:#60A5FA,color:#fff
    style D fill:#164E63,stroke:#22D3EE,color:#fff
    style E fill:#164E63,stroke:#22D3EE,color:#fff
    style F fill:#422006,stroke:#FBBF24,color:#fff
    style G fill:#422006,stroke:#FBBF24,color:#fff
```

### 1. Camera Input — `src/cv/motion.ts`

- Uses `getUserMedia` with a target resolution of 1280 × 720.
- Uses `requestVideoFrameCallback` when available to process new camera frames rather than repeatedly processing the same frame.
- Mirrors landmark coordinates horizontally using `1 - x`.
- Converts coordinates into a reference frame with a width of 1280 pixels.
- Handles camera permission errors, unavailable cameras, and interruptions.

Camera access requires HTTPS or localhost.

### 2. Hand Detection — MediaPipe Hand Landmarker

The system uses Google's pretrained MediaPipe Hand Landmarker to detect:

- 21 landmarks per hand.
- Up to two hands simultaneously.
- Wrist, finger joints, and fingertips.

Inference runs through WebAssembly (WASM), using GPU acceleration when available and falling back to CPU when necessary.

The WASM files and hand landmark model are bundled with the application, avoiding a runtime dependency on a third-party CDN.

### 3. Feature Engineering — `src/cv/features.ts`

Raw landmark coordinates change when the hand moves, rotates, or gets closer to the camera. The feature pipeline transforms hand landmarks into a normalized numerical representation for classification.

The final exported classifier expects **61 input features per hand**. The training notebook and browser implementation must use the same feature order and normalization; the parity fixture and test are included to detect differences between the Python and TypeScript implementations.

The feature stage prepares the hand data for the classifier rather than passing raw camera frames directly to the model. The exported model requires exactly 61 values, so the Python and TypeScript feature outputs must be checked for matching length, order, and normalization with the included parity test before release.

### 4. Gesture Classification — `src/cv/pose.ts`

The classifier recognizes nine gestures:

`fist` · `open` · `point` · `two` · `pinch` · `thumb` · `horns` · `shaka` · `none`

The deployed classifier uses the exported MLP model. Geometric rules are retained in the evaluation notebook as an offline baseline for comparison; they are not part of the current game classifier.

```mermaid
flowchart TD
    A["61 Hand Features"] --> B["Exported MLP Model"]
    B --> C["Gesture Probabilities"]
    C --> D["Recognized Gesture"]
```

#### The MLP Model

The selected classifier is a Multi-Layer Perceptron (MLP) with this architecture:

**61 → 128 → 64 → 32 → 9**

The input layer receives 61 features, the three hidden layers learn increasingly useful combinations of those features, and the output layer produces scores for the nine gesture classes.

The exported JSON stores the class names, StandardScaler parameters, weights, and biases. The browser performs the forward-pass calculations directly, without loading scikit-learn, TensorFlow, or ONNX Runtime.

#### Geometric Fallback Rules

A geometric rules-based classifier is retained in Notebook 05 as an offline baseline. It estimates poses using hand geometry and is compared with the MLP during evaluation; it is not included in the current deployed game pipeline.

This allows the game to retain basic gesture recognition even without the exported model.

### 5. Temporal Gesture Engine — `src/cv/engine.ts`

Recognizing a hand pose is not enough to activate every spell.

Some spells require a sequence of gestures, while others depend on movement, speed, or the relationship between two hands.

The temporal engine interprets these patterns using explicit rules.

| Mechanism | Purpose |
|---|---|
| **Pose Smoothing** | Requires two consecutive matching frames before changing the stable pose. |
| **Hold Duration** | Activates spells after a gesture remains stable for a specified duration. |
| **Hand Velocity** | Measures movement over a 220ms window for Wind Gust and Quake. |
| **Finger Trajectory** | Tracks the index finger over 1.6s to detect circular movements. |
| **Two-Hand Interaction** | Measures the distance between hands for Frost Nova and Time Warp. |
| **Cooldowns** | Prevents unintended repeated spell activation. |

This temporal layer is rule-based rather than learned, making its behavior easier to understand, test, and adjust.

### Gesture-to-Gameplay Sequence

The following sequence illustrates how a player's hand movement becomes an in-game action.

```mermaid
sequenceDiagram
    actor User
    participant Camera
    participant MP as MediaPipe
    participant FE as Feature Extraction
    participant ML as Pose Classifier
    participant GE as Gesture Engine
    participant Game

    User->>Camera: Perform Hand Gesture
    Camera->>MP: Capture Video Frame
    MP->>FE: Extract 21 Landmarks
    FE->>ML: Generate 61 Features

    ML->>GE: Predicted Gesture
    GE->>GE: Check Stability and Movement
    GE->>Game: Activate Recognized Spell
    Game->>User: Display Spell Effect
```

### 6. Performance and Diagnostics

- Only newly available camera frames are processed.
- Frames are not stored after processing.
- A developer diagnostics screen is available through `?debug` or the **F3** key.

The diagnostics display:

- FPS.
- Detection time.
- Number of detected hands.
- Raw and stabilized gesture predictions.

---

## 🧪 Machine Learning Workflow

Python is used for dataset exploration, preprocessing, feature engineering, training, evaluation, and model export. The deployed game runs inference in the browser.

### Offline Model Development Flow

```mermaid
flowchart LR
    A["Gesture Dataset"] --> B["EDA and Cleaning"]
    B --> C["Preprocessing"]
    C --> D["Feature Engineering<br/>61 Features"]
    D --> E["GroupKFold Training<br/>6 Folds by Person"]
    E --> F["Evaluation and Error Analysis"]
    F --> G["Final Training and JSON Export"]
    G -.-> H["Browser Inference"]
```

The project contains six notebooks, intended to be run in order:

| # | Notebook | Main Responsibilities | Key Output |
|---|---|---|---|
| 01 | `01_data_exploration_eda.ipynb` | Inspect dataset structure, labels, distributions, and sample landmarks. | Exploration results |
| 02 | `02_preprocessing.ipynb` | Prepare and clean landmark data and labels. | Prepared arrays |
| 03 | `03_feature_engineering.ipynb` | Normalize landmarks and create model features and augmented variants. | Feature arrays |
| 04 | `04_training.ipynb` | Compare MLP candidates using six-fold GroupKFold grouped by participant. | `work/cv_results.npz`, `work/chosen.json` |
| 05 | `05_evaluation.ipynb` | Evaluate out-of-fold predictions, compare with geometric rules, inspect per-class and per-person results, and analyze errors. | Evaluation tables and figures |
| 06 | `06_export.ipynb` | Train the selected model on all available data, export it, and verify numerical parity. | `public/models/pose_model.json`, `src/cv/parity.fixture.json` |

### Dataset and Split Strategy

The training workflow reports **8,080 samples from 13 participants**, covering nine gesture labels. Each sample is represented by hand-landmark data and its corresponding gesture label.

Notebook 04 uses **GroupKFold with six folds**, grouping samples by participant (`persons`). In each iteration, one fold of participants is held out for testing while the other five folds are used for training. Across the six iterations, every sample receives an out-of-fold prediction from a model that did not train on that participant.

This is not a single random 80/20 holdout split. Grouping by participant is intended to measure how well the model handles people it did not see during training and to reduce overly optimistic results caused by similar frames from the same person appearing on both sides of a split.

### Training Decisions

- **Participant-based validation:** `GroupKFold(n_splits=6)` keeps each participant within one fold.
- **Training-only augmentation:** Original, mirrored, rotated, and rotated-plus-mirrored versions are added to the training portion only. The held-out test samples remain unaugmented.
- **Candidate comparison:** The 61-feature small and deep MLP candidates are compared using Accuracy and Macro-F1. The selected candidate is `deep_61` with hidden layers `(128, 64, 32)`.
- **Feature scaling:** `StandardScaler` is fitted as part of the model pipeline.
- **Final model training:** After evaluation, Notebook 06 retrains the selected configuration on all available samples and their training augmentations.
- **Export verification:** The exported JSON forward pass is compared with scikit-learn probabilities; the notebook reports a maximum difference of `0.0` on its verification samples.

The final model's 100% training accuracy is a training-set result, not an estimate of performance on unseen people. The out-of-fold evaluation is the more relevant generalization estimate.

## 📊 Results and Evaluation

The following results come from Notebook 05. The main evaluation uses out-of-fold predictions from the participant-based GroupKFold process.

### Overall Model Comparison

| Model | Accuracy | Macro-F1 |
|---|---:|---:|
| Deep MLP (`deep_61`) | **95.01%** | **92.9%** |
| Geometric Rules baseline | 95.1% | 90.1% |

The geometric baseline has a marginally higher Accuracy, while the selected Deep MLP achieves the stronger Macro-F1. Therefore, it would be inaccurate to claim that the MLP wins on every metric.

### Per-Gesture Results — Deep MLP

| Gesture | Precision | Recall | F1-score |
|---|---:|---:|---:|
| `fist` | 0.99 | 0.93 | 0.96 |
| `open` | 0.96 | 0.91 | 0.94 |
| `point` | 1.00 | 0.99 | 0.99 |
| `two` | 0.93 | 0.98 | 0.96 |
| `pinch` | 1.00 | 1.00 | 1.00 |
| `thumb` | 0.84 | 0.97 | 0.90 |
| `horns` | 0.98 | 0.99 | 0.98 |
| `shaka` | 0.95 | 1.00 | 0.97 |
| `none` | 0.69 | 0.64 | 0.66 |

The weakest recall is for `none` (0.64), followed by `open` (0.91). These classes are useful priorities for future data collection and model improvement.

### Why Participant-Based Evaluation Matters

Notebook 05 also compares the participant-based split with an additional block-based experiment:

| Evaluation Setup | Accuracy |
|---|---:|
| Grouped by participant (unseen people) | **95.01%** |
| Grouped by recording blocks (same people can appear in train and test) | 98.33% |

The higher block-based score illustrates how allowing the same participants to appear in both training and testing can produce a more optimistic estimate. The participant-based result is the primary evaluation reported here.

### Error Analysis and Limitations

The evaluation contains **403 incorrect predictions out of 8,080 samples**. The notebook also reviews results by participant and inspects the most confident incorrect predictions to help identify difficult gestures and possible labeling issues.

These are offline dataset results. They should not be interpreted as a guarantee of real-world accuracy for every camera, lighting condition, hand position, or unseen user. Real-world FPS and latency should be reported only from a documented measurement run.

## 🗂️ Project Architecture

```text
elemental-wizard/
│
├── src/
│   ├── cv/
│   │   ├── motion.ts
│   │   ├── features.ts
│   │   ├── pose.ts
│   │   ├── engine.ts
│   │   ├── engine.test.ts
│   │   ├── parity.fixture.json
│   │   └── parity.test.ts
│   │
│   ├── game/
│   │   ├── Game.ts
│   │   ├── worlds/
│   │   ├── ghosts/
│   │   ├── spells/
│   │   ├── audio/
│   │   └── fx/
│   │
│   ├── ui/
│   ├── assets/
│   ├── App.tsx
│   └── TitleScreen.tsx
│
├── notebook/
│   ├── 01_data_exploration_eda.ipynb
│   ├── 02_preprocessing.ipynb
│   ├── 03_feature_engineering.ipynb
│   ├── 04_training.ipynb
│   ├── 05_evaluation.ipynb
│   ├── 06_export.ipynb
│   └── requirements.txt
│
├── public/
│   └── models/
│       └── pose_model.json
│
├── scripts/
│   └── prepare.mjs
│
├── TEAM_CV.md
├── package.json
├── package-lock.json
└── README.md
```

The `parity.fixture.json` and `parity.test.ts` files help verify that the browser-side feature extraction and model inference remain consistent with the Python export pipeline.

### Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript 5.9 |
| Build Tool | Vite 7 |
| Graphics | Canvas 2D |
| Audio | Web Audio API |
| Computer Vision | MediaPipe Tasks Vision |
| Browser Inference | WebAssembly (WASM), JavaScript Matrix Operations |
| Machine Learning | Python, NumPy, pandas, scikit-learn |
| Data Visualization | Matplotlib |
| Experiment Environment | Jupyter Notebook |
| Testing | Vitest |
| Styling | Tailwind CSS 4 |

---

## 🚀 Installation and Usage

### Prerequisites

- Node.js and npm.
- A modern Chrome or Edge browser.
- A webcam.
- Camera permission enabled.

Python is only required if you want to reproduce the model training workflow.

### 1. Clone the Repository

```bash
git clone https://github.com/Rana369-Tarek/Elemental-Wizard.git
cd Elemental-Wizard
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

Allow camera access when prompted.

### Available Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server. |
| `npm test` | Run the game engine and gesture logic tests. |
| `npm run build` | Run type checks and create the production build. |
| `npm run preview` | Preview the production build locally. |

### 4. Production Build

```bash
npm run build
```

The generated `dist/` directory contains the static website and can be deployed to platforms such as Netlify, Vercel, or GitHub Pages, provided the deployment configuration supports the application.

HTTPS is required for webcam access on deployed websites. Localhost is an exception.

### 5. Exporting a New Gesture Model

After completing Notebook 06, the exported model is written to:

```text
public/models/pose_model.json
```

Rebuild or restart the development server so the application can use the updated model.

---

## 🙏 Acknowledgments

- **Google MediaPipe Hand Landmarker:** Pretrained hand detection and landmark extraction.
- **scikit-learn:** MLP training, preprocessing, and model evaluation.
- **React and Vite:** Frontend development and build tooling.
- **Vitest:** Automated testing.

---

<div align="center">

**Built with code, creativity, and two hands. ✋🤚**

### 🧙‍♂️ Elemental Wizard

*Your hands are your magic.*

</div>
