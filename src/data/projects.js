// Projects and hackathon entries. `kind` is the small label above each title.
// `demo` picks the small in-browser experiment shown with the project
// (one of: ledger, detector, regression, recs, rl, fraud — see src/components/demos). Leave it out for no demo.
// `rank` sets the order in the lab (1 = shown first), across projects and hackathons alike: lead with the strongest.
// `results` are headline numbers shown on the card. Only put measured results here, with what they were measured on.

export const projects = [
  {
    title: 'LedgerLine',
    rank: 3,
    demo: 'ledger',
    kind: 'Full-stack · Online ML',
    description: 'An expense tracker that flags unusual transactions the moment they come in.',
    details:
      'Each transaction is scored by an online anomaly-detection model built with river, so it keeps learning from new data instead of being retrained in batches. FastAPI and SQLAlchemy 2.0 on the back end, React on the front, all running under Docker Compose and deployed through GitHub Actions.',
    tags: ['FastAPI', 'React', 'SQLAlchemy 2.0', 'river', 'Docker Compose', 'GitHub Actions'],
    // Source link hidden until the code is pushed (the repo is empty). Then add back:
    // github: 'https://github.com/abhiram35/Ledgerline',
  },
  {
    title: 'Multi-Object Detection',
    rank: 2,
    demo: 'detector',
    kind: 'Computer vision',
    description: 'A single-stage object detector written from scratch in PyTorch.',
    details:
      'YOLO/SSD-style, with no pretrained model or detection library: anchor generation, IoU-based target matching, a three-part loss (objectness with hard-negative mining, classification, smooth-L1 box regression), NMS, and VOC-style mAP, all written by hand and unit-tested. Also trained from scratch on a 4-class COCO128 subset, where the drop from synthetic to real photos was the most useful lesson.',
    tags: ['PyTorch', 'Anchors', 'IoU matching', 'NMS', 'mAP'],
    results: [{ value: '0.83', label: 'mAP@0.5 on synthetic multi-object data' }],
    github: 'https://github.com/abhiram35/multi-object-detection',
  },
  {
    title: 'Crop Yield Prediction',
    rank: 6,
    demo: 'regression',
    kind: 'Regression',
    description: 'Predicts crop yield from rainfall, soil quality, farm size, sunlight and fertiliser.',
    details:
      'Compares linear regression, a random forest and gradient boosting on 3,000 farms with 5-fold cross-validation, then serves the chosen model in a Streamlit app where you set the inputs with sliders.',
    tags: ['Python', 'scikit-learn', 'pandas', 'Streamlit'],
    github: 'https://github.com/abhiram35/Ml_crop-prediction',
  },
  {
    title: 'Movie Recommendations',
    rank: 5,
    demo: 'recs',
    kind: 'Recommender system',
    description: 'A content-based recommender that finds movies similar to the one you liked.',
    details:
      'Genres, keywords, tagline, cast and director are combined into one text profile per film and vectorised with TF-IDF; titles are ranked by cosine similarity, with fuzzy matching so typos still find the right film. Served as a Streamlit app.',
    tags: ['Python', 'scikit-learn', 'pandas', 'TF-IDF', 'Streamlit'],
    results: [{ value: '4,803', label: 'films indexed' }],
    github: 'https://github.com/abhiram35/movie_recommendation',
  },
];

export const hackathons = [
  {
    title: 'RL Trading Agent',
    rank: 4,
    demo: 'rl',
    kind: 'KSSEM Hackathon',
    description: 'A reinforcement-learning agent that trades on technical indicators.',
    details:
      'Trained with PPO (Stable-Baselines3) in a custom Gymnasium environment that chooses buy, sell or hold from RSI, MACD, volume and price history. Served through FastAPI with MongoDB storage and a React dashboard on top.',
    tags: ['Stable-Baselines3', 'Gymnasium', 'FastAPI', 'MongoDB', 'React'],
    github: 'https://github.com/abhiram35/hackathon26',
  },
  {
    title: 'Return Fraud Detector',
    rank: 1,
    demo: 'fraud',
    kind: 'Razorpay Buildathon',
    description: 'Scores every e-commerce return for fraud risk and routes the risky ones to an LLM agent for review.',
    details:
      'A Random Forest scores each return from timing, reason, photo evidence and customer history. Instead of tuning for accuracy, the routing threshold is chosen to minimise expected money lost: a missed fraud costs far more than a second look. Flagged returns go to a Claude-based verifier that either clears them with logged reasoning or escalates to a human, and every decision lands in an audit log. Served with FastAPI and a live dashboard.',
    tags: ['scikit-learn', 'pandas', 'FastAPI', 'Claude API', 'SQLite'],
    results: [
      { value: '97.5%', label: 'of fraud caught (held-out recall)' },
      { value: '−87.6%', label: 'expected loss vs approving every return' },
    ],
    github: 'https://github.com/abhiram35/razorpay',
  },
];
