import pandas as pd
from sklearn.linear_model import LinearRegression
import joblib

# Load dataset
data = pd.read_csv("weather_data.csv")

# Inputs
X = data[["temperature", "humidity"]]

# Output
y = data["rain_probability"]

# Train model
model = LinearRegression()

model.fit(X, y)

# Save model
joblib.dump(model, "rain_model.pkl")

print("Linear Regression Model Trained Successfully")