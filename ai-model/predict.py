import sys
import joblib
import pandas as pd

# Load model
model = joblib.load("rain_model.pkl")

# Read arguments
temperature = float(sys.argv[1])
humidity = float(sys.argv[2])

# Create dataframe
input_data = pd.DataFrame({
    "temperature": [temperature],
    "humidity": [humidity]
})

# Predict probability
prediction = model.predict(input_data)[0]

# Limit range
prediction = max(0, min(100, prediction))

# Rain classification
raining = 1 if prediction >= 50 else 0

print(f"{raining},{round(prediction)}")