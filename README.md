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

### 🪄 Spells and Gestures

| Spell | Gesture / Movement | Activation Condition | Mana |
|---|---|---|---:|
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
    B --> C["Feature Extraction<br/>57 Features"]
    C --> D["Pose Classification<br/>MLP + Rules"]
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

Raw landmark coordinates change when the hand moves, rotates, or gets closer to the camera.

To make gesture recognition more robust, the system transforms the landmarks into normalized geometric features.

The process consists of:

1. **Translation Normalization:** Move the wrist to `(0, 0)`.
2. **Scale Normalization:** Normalize the distance between the wrist and middle-finger base to 1.
3. **Rotation Normalization:** Rotate the hand so the middle-finger base points upward.
4. **Feature Extraction:**
   - 38 coordinate features from 19 landmarks × 2 coordinates.
   - 19 geometric distance features.

**Total: 57 features per hand.**

The same feature extraction logic is implemented in both `features.ts` and Notebook 03, ensuring that the training pipeline and browser inference use compatible representations.

### 4. Gesture Classification — `src/cv/pose.ts`

The classifier recognizes nine gestures:

`fist` · `open` · `point` · `two` · `pinch` · `thumb` · `horns` · `shaka` · `none`

The system uses a model-first, rules-based fallback strategy.

```mermaid
flowchart TD
    A["Hand Features"] --> B{"Is the trained model available?"}

    B -->|No| C["Geometric Rules"]
    B -->|Yes| D["MLP Prediction"]

    D --> E{"Confidence >= 0.6?"}

    E -->|Yes| F["Use Model Prediction"]
    E -->|No| C

    C --> G["Fallback Prediction"]
    F --> H["Recognized Gesture"]
    G --> H
```

#### The MLP Model

The custom classifier is a small Multi-Layer Perceptron:

**57 → 64 → 32 → 9**

It contains approximately 6,089 trainable parameters.

The exported JSON file stores the model's weights, biases, and scaling parameters. The browser performs the matrix operations directly, without requiring TensorFlow or ONNX Runtime.

#### Geometric Fallback Rules

The project also includes a geometric rules-based classifier.

It uses finger extension ratios, open-finger counts, thumb position, and pinch detection to estimate the hand pose.

The fallback provides a second classification path when:

- The trained model is unavailable.
- The model's confidence falls below the configured threshold.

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
    FE->>ML: Generate 57 Features

    alt Model Available and Confidence >= 0.6
        ML->>GE: Predicted Gesture
    else Model Unavailable or Low Confidence
        ML->>GE: Rule-Based Fallback
    end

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

Python is used exclusively for dataset preparation and model development. The deployed game performs inference directly in the browser.

### Offline Model Development Flow

```mermaid
flowchart LR
    A["Gesture Dataset"] --> B["EDA and Cleaning"]
    B --> C["Preprocessing"]
    C --> D["Feature Engineering<br/>57 Features"]
    D --> E["MLP Training"]
    E --> F["Model Evaluation"]
    F --> G["JSON Model Export"]

    G -.-> H["Browser Inference"]

    style A fill:#172554,stroke:#60A5FA,color:#fff
    style B fill:#172554,stroke:#60A5FA,color:#fff
    style C fill:#172554,stroke:#60A5FA,color:#fff
    style D fill:#164E63,stroke:#22D3EE,color:#fff
    style E fill:#164E63,stroke:#22D3EE,color:#fff
    style F fill:#164E63,stroke:#22D3EE,color:#fff
    style G fill:#422006,stroke:#FBBF24,color:#fff
    style H fill:#422006,stroke:#FBBF24,color:#fff
```

The project includes five Jupyter notebooks.

| # | Notebook | Main Responsibilities | Output |
|---|---|---|---|
| 01 | `01_data_exploration_eda` | Dataset dimensions, missing values, duplicates, gesture distribution, hand position, and sample visualization. | Exploratory analysis |
| 02 | `02_preprocessing` | Data cleaning, duplicate removal, gesture filtering, and landmark preparation. | `work/pts.npy` |
| 03 | `03_feature_engineering` | Landmark normalization, 57-feature extraction, geometric rules, and visualization. | `work/X.npy` |
| 04 | `04_training` | Dataset splitting, MLP training, and training diagnostics. | `work/model.joblib` |
| 05 | `05_evaluation_export` | Model evaluation, classification report, confusion matrix, error analysis, final training, and JSON export. | `public/models/pose_model.json` |

### Dataset

The gesture dataset contains approximately:

- **8,080 samples**
- **9 gesture classes**
- **18 participants**
- **405 recording segments**

Each row represents a hand sample containing a gesture label and 21 landmark coordinates:

`x0, y0, x1, y1, ..., x20, y20`

The dataset is stored in CSV format.

### Training Environment

Install the Python dependencies:

```bash
pip install -r notebook/requirements.txt
```

Then launch Jupyter:

```bash
cd notebook
jupyter notebook
```

Run the notebooks in order, from 01 through 05.

Before running the notebooks, configure the dataset path, label column, and coordinate aspect ratio in the relevant setup cells.

### Important Training Decisions

- **Temporal block splitting:** Consecutive frames are highly correlated. Random sample-level splitting can place nearly identical frames in both training and testing sets.
- **Mirrored augmentation:** Mirrored samples are added to training to improve robustness to left- and right-hand variations.
- **Feature scaling:** `StandardScaler` is applied before the MLP.
- **Model export verification:** The exported JSON inference implementation is compared against scikit-learn predictions, with a target maximum deviation below `1e-6`.
- **Three-way evaluation:** The evaluation notebook compares the geometric rules, the MLP model, and the actual model-plus-fallback decision strategy.

**Evaluation note:** The current split still contains recording segments shared between training and testing. A fully recording-independent evaluation is therefore still pending. The reported test accuracy should be interpreted as preliminary rather than as a definitive measure of generalization to unseen recordings or participants.

---

## 📊 Results and Evaluation

The following measurements represent the current evaluation run.

| Metric | Result |
|---|---:|
| Test samples | 1,690 |
| **Test Accuracy** | **97.93%** |
| Training Accuracy | 99.95% |
| Generalization Gap | 2.02 percentage points |
| Number of Test Errors | 35 |

### Error Analysis

The current errors are concentrated in a few gesture pairs:

| Actual Gesture | Predicted Gesture | Errors |
|---|---|---:|
| `none` | `open` | 15 |
| `fist` | `thumb` | 11 |
| `open` | `none` | 7 |
| `thumb` | `fist` | 2 |

The confusion between `fist` and `thumb` was also observed during practical gameplay testing.

This is an important area for further dataset inspection and model improvement.

### Evaluation Limitations

The current evaluation split has shared recording segments between training and testing. Consequently, the current accuracy does not establish performance on completely unseen recordings.

A recording-independent evaluation is planned before making stronger generalization claims.

Additional measurements such as real-world FPS, detection latency, and performance on unseen participants should be reported only after being measured under documented conditions.

---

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
│   │   └── engine.test.ts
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
│   ├── 05_evaluation_export.ipynb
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
git clone <YOUR_REPOSITORY_URL>
cd elemental-wizard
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

After completing Notebook 05, the exported model is written to:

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