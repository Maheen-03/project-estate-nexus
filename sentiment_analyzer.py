import pandas as pd
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer 

# Initialize the VADER analyzer once when the module is imported
analyzer = SentimentIntensityAnalyzer()

# --- Core Sentiment Analysis Function ---

def analyze_single_comment(comment: str) -> float:
    """
    Calculates the VADER compound score for a single piece of text.
    Score ranges from -1.0 (most negative) to +1.0 (most positive).
    """
    if not comment or pd.isna(comment):
        return 0.0 # Return neutral score for empty/NaN comments
        
    vs = analyzer.polarity_scores(comment)
    return vs['compound']

# --- Aggregation Function for Property Worthiness ---

def get_property_worthiness(comments: list[str]) -> tuple[str, str]:
    """
    Analyzes a list of comments, calculates the average sentiment, and
    returns a clear verdict on the property's worthiness.

    Returns: (recommendation_text, emoji)
    """
    if not comments:
        return "No Reviews Yet", "➖"
        
    # 1. Analyze every comment and get a list of scores
    scores = [analyze_single_comment(comment) for comment in comments]
    
    # 2. Calculate the average score (the worthiness score)
    avg_score = sum(scores) / len(scores)

    # 3. Apply the logic to determine the recommendation
    if avg_score >= 0.2:
        recommendation = "Highly Recommended"
        emoji = "🌟"
    elif avg_score >= -0.1:
        # A broader range for 'mixed but leaning positive/neutral'
        recommendation = "Worth Considering (Generally Positive)"
        emoji = "👍"
    else:
        recommendation = "Not Recommended (Negative Sentiment)"
        emoji = "❌"
        
    return recommendation, emoji

# --- Utility Function to demonstrate the backend calculation ---

def get_average_score(comments: list[str]) -> float:
    """Calculates the raw average sentiment score."""
    if not comments:
        return 0.0
    scores = [analyze_single_comment(comment) for comment in comments]
    return sum(scores) / len(scores)
