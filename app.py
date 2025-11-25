import streamlit as st
import pandas as pd
import numpy as np
from price_predictor import predict_price, REQUIRED_FEATURES # Import the predictor module

# --- Helper Function for Formatting ---
def format_price(price):
    """Formats a number as Pakistani Rupees (millions/crores)."""
    if price >= 10000000:
        return f"Rs. {price / 10000000:.2f} Crore"
    elif price >= 100000:
        return f"Rs. {price / 100000:.2f} Lac"
    else:
        return f"Rs. {price:,.0f}"

# --- Configuration ---
st.set_page_config(layout="centered", page_title="Real Estate Price Predictor")
st.title("💰 Property Price Valuation Tool")
st.markdown("---")

# --- Price Prediction Form ---

st.header("Predict New Property Price")
st.markdown("Enter the characteristics of the property below to get an instant price estimate based on our trained model.")

# --- Define Feature Options (Must match your model's categories) ---
# NOTE: These lists MUST contain all categories your model saw during training.
# You may need to adjust these based on the unique values in your original 'zameen_filtered.csv'.

CITY_OPTIONS = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi']
AREA_UNIT_OPTIONS = ['Marla', 'Kanal', 'Square Feet']
SECTOR_OPTIONS = ['Punjab', 'Sindh', 'Islamabad Capital Territory', 'Khyber Pakhtunkhwa']
PURPOSE_OPTIONS = ['For Sale'] # Only 'For Sale' since you filtered your training data

with st.form("price_prediction_form"):
    
    # --- NUMERICAL INPUTS ---
    st.subheader("Property Dimensions")
    col1, col2 = st.columns(2)
    
    with col1:
        bedrooms = st.number_input("Bedrooms", min_value=1, max_value=15, value=3, step=1)
        bathrooms = st.number_input("Bathrooms", min_value=1, max_value=15, value=2, step=1)
        
    with col2:
        area_value = st.number_input("Area Size", min_value=5.0, value=100.0, step=5.0)
        area_unit = st.selectbox("Area Unit", AREA_UNIT_OPTIONS)

    # --- GEOGRAPHICAL INPUTS ---
    st.subheader("Location Details")
    col3, col4 = st.columns(2)

    with col3:
        city = st.selectbox("City", CITY_OPTIONS)
        sector = st.selectbox("Sector/Province", SECTOR_OPTIONS)
        
    with col4:
        # Latitude and Longitude are required by the model but often tricky for users.
        # Provide sensible defaults or let them input.
        latitude = st.number_input("Latitude", value=33.6844, step=0.001, format="%.4f")
        longitude = st.number_input("Longitude", value=73.0479, step=0.001, format="%.4f")

    # Hidden/Fixed Inputs
    # The purpose is fixed because the model was trained only on 'For Sale'
    purpose = 'For Sale'
    
    submitted = st.form_submit_button("Get Price Prediction", type="primary")

    if submitted:
        # Package the inputs into the dictionary required by the predictor module
        input_data = {
            'latitude': latitude,
            'longitude': longitude,
            'bathrooms': bathrooms,
            'area_value': area_value,
            'bedrooms': bedrooms,
            'city': city,
            'sector': sector,
            'purpose': purpose,
            'area_unit': area_unit
        }

        # Validate that all required features were captured
        if set(input_data.keys()) != set(REQUIRED_FEATURES):
            st.error("Internal Error: Input features do not match model requirements. Please check console.")
        else:
            # Get the prediction
            with st.spinner("Calculating valuation..."):
                predicted_price_value = predict_price(input_data)
            
            if predicted_price_value > 0:
                # Display the result
                formatted_price_str = format_price(predicted_price_value)

                st.markdown("---")
                st.success("✅ Prediction Complete!")
                st.balloons()
                
                st.markdown(
                    f"""
                    <div style="padding: 20px; border: 2px solid #3CB371; border-radius: 10px; background-color: #F0FFF0;">
                        <h2 style="color: #3CB371; text-align: center; margin-bottom: 0px;">
                            Estimated Market Value:
                        </h2>
                        <h1 style="text-align: center; margin-top: 5px;">
                            {formatted_price_str}
                        </h1>
                        <p style="text-align: center; color: #696969;">
                            This estimate is based on {len(CITY_OPTIONS)} cities and key property features.
                        </p>
                    </div>
                    """, 
                    unsafe_allow_html=True
                )
            else:
                st.warning("Could not generate a prediction. Please check if the model file is loaded correctly and all inputs are valid.")