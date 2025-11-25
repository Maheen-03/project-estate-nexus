import sklearn
import sys

print("--- SCALING PROBLEM DIAGNOSTICS ---")
print(f"1. Scikit-learn Version: {sklearn.__version__}")
print(f"2. Scikit-learn Path: {sklearn.__file__}")
print(f"3. Python Interpreter Path: {sys.executable}")
print("---------------------------------")
print("If the version is NOT 1.7.2, the Streamlit app is using the wrong environment.")