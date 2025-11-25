import streamlit as st

import pandas as pd

import time



# --- MONGODB IMPORTS ---

from pymongo import MongoClient

from bson.objectid import ObjectId



# Import price prediction functions

from price_predictor import predict_price, REQUIRED_FEATURES



# =================================================================

# CONFIGURATION - FINALIZED WITH YOUR DATA STRUCTURE

# =================================================================



# Your MONGODB_URI

MONGO_URI = "mongodb+srv://Sufyan:Sufyan4541@cluster0.fqxg7wu.mongodb.net/Sufyan?retryWrites=true&w=majority&appName=Cluster0"

# Your DATABASE_NAME

DATABASE_NAME = "Sufyan"



# --- CONVERSION CONSTANTS ---

MARLA_TO_SQFT = 272.25

KANAL_TO_SQFT = 5445.0



# --- PREDEFINED AREA OPTIONS (Combined Value + Unit) ---

PREDEFINED_AREAS = [

    "Select Area",

    "5 Marla", "8 Marla", "10 Marla", "15 Marla",

    "1 Kanal", "2 Kanal", "4 Kanal",

    "1000 Square Feet", "2000 Square Feet", "4000 Square Feet"

]



# --- HARDCODED GEOLOCATION LOOKUP TABLE (Needed for Price Prediction) ---

SECTOR_COORDINATES = {

    'Select City': {

        'Select Sector': {'lat': 33.6844, 'lon': 73.0479, 'province': 'Punjab'}

    },

    'Islamabad': {

        'E-11/1': {'lat': 33.7040, 'lon': 72.9690, 'province': 'Islamabad Capital Territory'},

        'F-10/2': {'lat': 33.7000, 'lon': 73.0400, 'province': 'Islamabad Capital Territory'},

        'G-13/4': {'lat': 33.6500, 'lon': 72.9600, 'province': 'Islamabad Capital Territory'},

        'I-8/3': {'lat': 33.6675, 'lon': 73.0805, 'province': 'Islamabad Capital Territory'},

    },

    'Lahore': {

        'DHA Phase V': {'lat': 31.4700, 'lon': 74.3700, 'province': 'Punjab'},

        'Johar Town': {'lat': 31.4600, 'lon': 74.2700, 'province': 'Punjab'},

        'Model Town': {'lat': 31.4900, 'lon': 74.3200, 'province': 'Punjab'},

    },

    'Karachi': {

        'Defence View': {'lat': 24.8300, 'lon': 67.0700, 'province': 'Sindh'},

        'Gulshan-e-Iqbal': {'lat': 24.9100, 'lon': 67.0900, 'province': 'Sindh'},

        'Clifton Block 2': {'lat': 24.8100, 'lon': 67.0200, 'province': 'Sindh'},

    },

    'Rawalpindi': {

        'Bahria Town Phase 8': {'lat': 33.5284, 'lon': 73.0805, 'province': 'Punjab'},

        'Chaklala Scheme III': {'lat': 33.6339, 'lon': 73.0722, 'province': 'Punjab'},

    }

}



# =================================================================

# GLOBAL HELPER FUNCTION (for Price Formatting in PKR)

# =================================================================

def format_price(price):

    """Formats a number as Pakistani Rupees (Crore/Lac/Thousands)."""

    try:

        price = float(price)

    except (ValueError, TypeError):

        return str(price)



    if price >= 10000000:

        return f"Rs. {price / 10000000:.2f} Crore"

    elif price >= 100000:

        return f"Rs. {price / 100000:.2f} Lac"

    else:

        return f"Rs. {price:,.0f}"



# =================================================================

# PRICE PREDICTION FORM FUNCTION

# =================================================================



def show_prediction_form():

    """Renders the interactive price prediction form with combined area input."""

    st.title("💰 Property Price Valuation Tool")

    st.markdown("Enter property details to get an estimated price based on our ML model.")



    # --- Define Feature Options ---

    CITY_OPTIONS = list(SECTOR_COORDINATES.keys())



    # --- GEOGRAPHICAL INPUTS (DEPENDENT DROPDOWNS) ---

    st.markdown("**Location Details**")

    city_col, sector_col = st.columns(2)

   

    with city_col:

        city = st.selectbox("City", CITY_OPTIONS, index=0, key='city_select')

       

    sector_options_dict = SECTOR_COORDINATES.get(city, SECTOR_COORDINATES['Select City'])

    sector_options = list(sector_options_dict.keys())

       

    with sector_col:

        selected_sector_key = st.selectbox("Sector/Block Name", sector_options, index=0, key='sector_select')

       

    # --- NUMERICAL INPUTS (INSIDE THE FORM) ---

    with st.form("price_prediction_form"):

        st.markdown("**Property Dimensions**")

        col1, col2 = st.columns(2)

       

        with col1:

            bedrooms = st.number_input("Bedrooms", min_value=1, max_value=15, value=3, step=1, key='bedrooms')

            bathrooms = st.number_input("Bathrooms", min_value=1, max_value=15, value=2, step=1, key='bathrooms')

           

        with col2:

            # --- MODIFIED: Single combined selection for Area ---

            selected_area_str = st.selectbox(

                "Property Area (Size & Unit)",

                PREDEFINED_AREAS,

                key='selected_area_str'

            )

           

        submitted = st.form_submit_button("Get Price Prediction", type="primary")



        if submitted:

            if city == 'Select City' or selected_sector_key == 'Select Sector':

                st.warning("🚨 Please select a specific City AND Sector/Block Name to proceed with prediction.")

                return

               

            if selected_area_str == 'Select Area':

                st.warning("🚨 Please select a valid Area Size and Unit.")

                return



            # --- 1. GEOGRAPHY & COORDINATES ---

            location_data = SECTOR_COORDINATES[city][selected_sector_key]

            latitude = location_data['lat']

            longitude = location_data['lon']

            sector = location_data['province'] # This is the 'province' data assigned to the 'sector' column

           

            # --- 2. PARSE AREA STRING & CONVERT TO SQFT ---

           

            # Clean up the string (e.g., replace multi-word unit with a placeholder) and split

            parts = selected_area_str.replace('Square Feet', 'SquareFeet').split()

           

            try:

                area_value_float = float(parts[0])

                area_unit_str = parts[1].replace('SquareFeet', 'Square Feet') # Unit name

            except IndexError:

                st.error("Error parsing area value. Please select a valid format.")

                return

            except ValueError:

                st.error("Error reading area number.")

                return



            # Calculate standardized area (in square feet) - NOT NEEDED FOR MODEL INPUT,

            # but used to pass the actual area_value feature to the model.

            area_value_for_model = area_value_float # Start with the numeric input

           

            if 'Marla' in area_unit_str:

                area_unit_final = 'Marla' # Match the categorical feature name

            elif 'Kanal' in area_unit_str:

                area_unit_final = 'Kanal' # Match the categorical feature name

            elif 'Feet' in area_unit_str:

                area_unit_final = 'Square Feet' # Match the categorical feature name

            else:

                 st.error("Unsupported area unit selected.")

                 return



            # --- 3. PREPARE INPUT DATA (CRITICAL: MUST MATCH REQUIRED_FEATURES) ---

            input_data = {

                'latitude': latitude,

                'longitude': longitude,

                'bathrooms': st.session_state.bathrooms,

                'area_value': area_value_for_model,  # <-- The numeric value (5, 8, 1, 1000, etc.)

                'bedrooms': st.session_state.bedrooms,

                'city': city,

                'sector': sector,

                'purpose': 'For Sale',

                'area_unit': area_unit_final,       # <-- The categorical unit ('Marla', 'Kanal', 'Square Feet')

            }

           

            # --- 4. RUN PREDICTION ---

            with st.spinner("Calculating valuation..."):

                predicted_price_value = predict_price(input_data)

           

            if predicted_price_value > 0:

                formatted_price_str = format_price(predicted_price_value)



                st.markdown("---")

                st.success("✅ Prediction Complete! Coordinates based on selected sector are used.")

               

                st.markdown(

                    f"""

                    <div style="padding: 15px; border: 2px solid #3CB371; border-radius: 8px; background-color: #F0FFF0;">

                        <h4 style="color: #3CB371; text-align: center; margin-bottom: 0px;">

                            Estimated Market Value ({selected_sector_key}, {city}):

                        </h4>

                        <h2 style="text-align: center; margin-top: 5px;">

                            {formatted_price_str}

                        </h2>

                    </div>

                    """,

                    unsafe_allow_html=True

                )

            else:

                st.warning("Prediction could not be generated. Please review the error message above.")



# Main app flow for the price predictor page

st.set_page_config(layout="wide", page_title="Property Price Prediction")

show_prediction_form()