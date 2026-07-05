\# CityPulse



\*\*Smart City Environmental Monitoring System\*\*



CityPulse is an IoT-enabled environmental monitoring system designed to continuously measure and analyze air quality, noise pollution, and environmental conditions in urban areas. Built with a focus on affordability and scalability, it combines embedded systems, machine learning, and web technologies to provide real-time insights into city health.



\## Dashboard UI



!\[CityPulse Dashboard](ui.jpeg)



\*(The image above represents the real-time web dashboard displaying live sensor data, active alerts, and sound classification).\*



\## Key Features



\* \*\*Real-Time Air Monitoring\*\*: Tracks PM2.5 particulate matter and general air quality (detecting CO₂, NH₃, VOCs) using specialized sensors.

\* \*\*Noise Analysis \& ML Classification\*\*: Not only measures ambient noise levels (dB) but uses machine learning to classify environmental sound sources (e.g., Traffic, Construction, Dog Bark, Horns).

\* \*\*Live Web Dashboard\*\*: A React-based interface utilizing WebSockets for zero-refresh, real-time metric updates and historical data charting.

\* \*\*Cost-Effective \& Scalable\*\*: Built around the affordable ESP32 microcontroller, allowing for widespread deployment of multiple sensor nodes across various city zones.



\## System Architecture



CityPulse operates on a three-tier architecture:



1\. \*\*Sensor Layer (IoT Node)\*\*: The ESP32 microcontroller acts as the brain of the node, initializing sensors, preprocessing raw data, and pushing JSON payloads to the server via Wi-Fi.

2\. \*\*Backend Layer (Server \& ML)\*\*: A Flask Python backend that ingests REST API data, stores records in a database, runs audio data through the ML classification model, and broadcasts updates via WebSockets.

3\. \*\*Frontend Layer (UI)\*\*: A React application that visualizes the environmental state, zone-wise metrics, and historical trends for end-users and city operators.



\## Technical Stack



\*\*Hardware Components:\*\*

\* \*\*ESP32 Development Board\*\*: Core processing and Wi-Fi transmission.

\* \*\*PM2.5 Sensor\*\*: Measures fine particulate matter concentration.

\* \*\*MQ135 Sensor\*\*: Detects hazardous gases and air quality variations.

\* \*\*DS18B20 Sensor\*\*: High-accuracy digital temperature monitoring.

\* \*\*Microphone Module\*\*: Captures ambient audio for noise level and ML classification.



\*\*Software \& Technologies:\*\*

\* \*\*Frontend\*\*: React.js, WebSockets, Charting Libraries

\* \*\*Backend\*\*: Python, Flask, REST APIs

\* \*\*Machine Learning\*\*: TensorFlow / Scikit-learn (using Mel-Frequency Cepstral Coefficients (MFCC) for audio feature extraction)

\* \*\*Data Transmission\*\*: HTTP POST (Sensor to Server), WebSockets (Server to Client)



\## Data Flow



1\. \*\*Collect\*\*: Sensors sample the environment at regular intervals.

2\. \*\*Transmit\*\*: The ESP32 packages readings into JSON and sends them to the Flask backend.

3\. \*\*Process \& Classify\*\*: The backend stores the metrics and feeds audio data into the trained ML model to predict sound categories.

4\. \*\*Broadcast\*\*: Processed data and ML predictions are pushed instantly to the React frontend via WebSocket events.



