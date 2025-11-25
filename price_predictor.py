import joblib
import pandas as pd
import numpy as np
import streamlit as st 
import os

# --- Configuration ---

# File name for the saved model - ***UPDATED FILENAME***
MODEL_PATH = 'compatible_real_estate_price_predictor.pkl'

# Features your model was trained on (CRITICAL: MUST match your training data)
REQUIRED_FEATURES = [
    'latitude', 'longitude', 'bathrooms', 'area_value', 'bedrooms',
    'city', 'sector', 'purpose', 'area_unit' # <--- This is the old feature set
]

# --- Model Loading and Prediction ---

@st.cache_resource
def load_model():
    """Loads the pre-trained ML pipeline."""
    if not os.path.exists(MODEL_PATH):
        # Using print() instead of st.error() here to prevent NameError on startup
        print(f"ERROR: Model file not found at '{MODEL_PATH}'. Prediction functionality disabled.")
        return None
        
    try:
        # Load the entire pipeline (preprocessor + regressor)
        pipeline = joblib.load(MODEL_PATH)
        return pipeline
    except Exception as e:
        # Catch version incompatibility and other loading errors
        print(f"CRITICAL ERROR loading model pipeline: {e}. Check scikit-learn compatibility.")
        return None

# Load the model once when the module is imported
MODEL_PIPELINE = load_model()

def predict_price(data: dict) -> float:
    """
    Takes a dictionary of features and returns a price prediction.
    Returns 0.0 if prediction fails (e.g., model failed to load or input error).
    """
    if MODEL_PIPELINE is None:
        # If model failed to load at startup, display error in the Streamlit UI now
        st.error(f"CRITICAL MODEL LOAD ERROR: Cannot proceed. File not found or is incompatible.")
        return -1.0 # Return -1.0 so property_predictor_app.py knows it failed

    try:
        # 1. Prepare data dictionary for the old model structure
        data_for_df = {}
        for feature in REQUIRED_FEATURES:
            # We must map the input from the app (which sends "area_unit" key)
            # to the old REQUIRED_FEATURES list.
            if feature == 'area_unit':
                # The app sends area_unit_str, which is available inside input_data 
                # as part of the parsing logic in property_predictor_app.py
                data_for_df[feature] = data.get('area_unit')
            else:
                data_for_df[feature] = data.get(feature)

        # 2. Convert the input dictionary to a DataFrame
        input_df = pd.DataFrame([data_for_df])
        
        # 3. Make the prediction
        prediction = MODEL_PIPELINE.predict(input_df)
        
        # Return the first element of the prediction array
        return float(prediction[0])
    
    except Exception as e:
        print(f"Prediction execution failed. Error: {e}")
        st.error(f"Prediction execution failed. Check if all category values are known to the model. Error: {e}")
        return -1.0