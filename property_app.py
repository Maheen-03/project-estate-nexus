import streamlit as st
import pandas as pd
import time 

# --- MONGODB IMPORTS ---
from pymongo import MongoClient
from bson.objectid import ObjectId 

# Import the custom analysis functions
from sentiment_analyzer import get_property_worthiness, get_average_score

# =================================================================
# CONFIGURATION - FINALIZED WITH YOUR DATA STRUCTURE
# =================================================================

# Your MONGODB_URI
MONGO_URI = "mongodb+srv://Sufyan:Sufyan4541@cluster0.fqxg7wu.mongodb.net/Sufyan?retryWrites=true&w=majority&appName=Cluster0"
# Your DATABASE_NAME
DATABASE_NAME = "Sufyan"

# *** FINALIZED COLLECTION AND FIELD NAMES ***
PROPERTIES_COLLECTION = "properties" 
COMMENTS_COLLECTION = "reviews"   
PROPERTY_ID_FIELD = "property"    # Field in REVIEWS linking back to PROPERTY
COMMENT_TEXT_FIELD = "comment"    # Field in REVIEWS containing the text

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
# DATA INTEGRATION FUNCTION (FETCHES FROM MONGODB)
# =================================================================

@st.cache_data
def fetch_property_data():
    """
    Connects to MongoDB, retrieves all properties, fetches associated 
    comments, and formats the data for the sentiment analysis.
    """
    try:
        # Connect to MongoDB
        client = MongoClient(MONGO_URI)
        db = client[DATABASE_NAME]
        
        properties_collection = db[PROPERTIES_COLLECTION]
        comments_collection = db[COMMENTS_COLLECTION]
        
        # 1. Fetch all properties
        properties_cursor = properties_collection.find({})
        property_list = list(properties_cursor)
        
        if not property_list:
            client.close()
            return []

        # 2. Fetch all comments and group them by property_id
        all_comments = comments_collection.find({})
        
        comments_by_property = {}
        for comment in all_comments:
            property_id = comment.get(PROPERTY_ID_FIELD) 
            comment_text = comment.get(COMMENT_TEXT_FIELD)
            
            if property_id:
                property_id_str = str(property_id) 
            else:
                continue

            if property_id_str and comment_text and isinstance(comment_text, str):
                if property_id_str not in comments_by_property:
                    comments_by_property[property_id_str] = []
                comments_by_property[property_id_str].append(comment_text)

        # 3. Combine properties and comments into the final required structure
        final_property_data = []
        for prop in property_list:
            prop_id_str = str(prop['_id']) 
            
            # --- Property Name Extraction and STRING SAFETY FIX ---
            property_name = prop.get('title')
            if not property_name:
                property_name = prop.get('address')
            if not property_name:
                property_name = prop.get('name', f'Property {prop_id_str[:4]}') 

            # CRITICAL: Ensure property_name is a string for the search filter
            if not isinstance(property_name, str):
                property_name = str(property_name)
            
            formatted_location = ""
            
            final_property_data.append({
                "id": prop_id_str, 
                "name": property_name, 
                "location": formatted_location, 
                "price": prop.get('price', 'N/A'),
                "comments": comments_by_property.get(prop_id_str, [])
            })
            
        client.close()
        return final_property_data

    except Exception as e:
        st.error(f"Error connecting to MongoDB or fetching data: {e}")
        return []

# =================================================================
# LISTING DASHBOARD VIEW
# =================================================================

def show_listings_dashboard(property_data_list):
    """Renders the main property listings and sentiment analysis dashboard."""
    st.title("🏡 Property Listings with Sentiment Analysis")
    
    # --- Controls for Refresh (Manual Only) ---
    col_dash_1, col_dash_2 = st.columns([1, 4])
    with col_dash_1:
        if st.button("🔄 Refresh Data", help="Fetch the latest data from MongoDB"):
            st.cache_data.clear()
            st.rerun()

    st.markdown("---")

    # --- Search/Filter Bar ---
    search_term = st.text_input("🔍 Search Properties by Name", "")
    st.markdown("---")

    st.markdown(f"Displaying **{len(property_data_list)}** property listings. The **Worthiness Verdict** is calculated live based on all current user comments.")

    # 1. Filter the property list based on the search term
    if search_term:
        search_term_lower = search_term.lower()
        filtered_property_list = [
            p for p in property_data_list 
            if search_term_lower in p['name'].lower()
        ]
        if not filtered_property_list:
            st.info(f"No properties found matching '{search_term}'. Showing all listings.")
            filtered_property_list = property_data_list 
    else:
        filtered_property_list = property_data_list


    # Display each property card
    for property_data in filtered_property_list:
        
        # 1. Calculate the sentiment verdict using the imported function
        verdict, emoji = get_property_worthiness(property_data["comments"])
        average_score = get_average_score(property_data["comments"])
        
        # 2. Format price using the dedicated helper function
        price_val = property_data['price']
        formatted_price = format_price(price_val) 
            
        # 3. Display the property card
        col_main, col_verdict = st.columns([3, 1])

        with col_main:
            st.subheader(property_data['name'])
            
            st.markdown(f"**Price:** {formatted_price} | **Comments:** {len(property_data['comments'])} reviews")
            
            # Display the comments section (accordion is clean)
            with st.expander("View All Comments"):
                if not property_data['comments']:
                    st.info("No reviews available for this property.")
                else:
                    for comment in property_data['comments']:
                        score = get_average_score([comment]) 
                        
                        if score > 0.1:
                            st.success(f"**Positive:** *{comment}*")
                        elif score < -0.1:
                            st.error(f"**Negative:** *{comment}*")
                        else:
                            st.info(f"**Neutral:** *{comment}*")

        with col_verdict:
            # 4. Display the sentiment analysis result prominently
            st.metric(
                label=f"Worthiness Verdict",
                value=f"{emoji} {verdict}",
                delta=f"Avg Score: {average_score:.3f}"
            )
            st.markdown(f"<br><br>", unsafe_allow_html=True) # Spacer
            
        st.markdown("---")

# =================================================================
# MAIN APPLICATION FLOW (No buttons)
# =================================================================

st.set_page_config(layout="wide", page_title="Estate Nexus Dashboard")

# Fetch data for the dashboard
with st.spinner('Connecting to MongoDB and fetching property data...'):
    property_data_list = fetch_property_data()

if not property_data_list:
    st.warning("No property data found or failed to connect to the database.")
    st.stop()
    
show_listings_dashboard(property_data_list)