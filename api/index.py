import os
import sys
import json
import joblib
import pandas as pd
import numpy as np
from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS

# Build absolute paths relative to this file so Vercel can find templates/static
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
# api/index.py is one level inside project root, so go up one level
ROOT_DIR = os.path.dirname(BASE_DIR)

TEMPLATE_DIR = os.path.join(ROOT_DIR, 'templates')
STATIC_DIR = os.path.join(ROOT_DIR, 'static')
MODELS_DIR = os.path.join(ROOT_DIR, 'models')

app = Flask(__name__, template_folder=TEMPLATE_DIR, static_folder=STATIC_DIR)
CORS(app)

# Fallback precomputed medians dictionary from data.csv (used if data.csv is missing or fails to load)
FALLBACK_MEDIANS = {
    "Q1A": 3.0, "Q1I": 22.0, "Q1E": 3609.0, "Q2A": 2.0, "Q2I": 21.0, "Q2E": 3511.0,
    "Q3A": 2.0, "Q3I": 22.0, "Q3E": 3898.0, "Q4A": 2.0, "Q4I": 21.0, "Q4E": 4258.0,
    "Q5A": 2.0, "Q5I": 21.0, "Q5E": 3237.0, "Q6A": 2.0, "Q6I": 22.0, "Q6E": 3248.0,
    "Q7A": 2.0, "Q7I": 22.0, "Q7E": 3702.0, "Q8A": 2.0, "Q8I": 22.0, "Q8E": 2871.0,
    "Q9A": 3.0, "Q9I": 22.0, "Q9E": 6139.0, "Q10A": 2.0, "Q10I": 21.0, "Q10E": 3375.0,
    "Q11A": 3.0, "Q11I": 21.0, "Q11E": 3215.0, "Q12A": 2.0, "Q12I": 22.0, "Q12E": 3767.0,
    "Q13A": 3.0, "Q13I": 21.0, "Q13E": 2381.0, "Q14A": 2.0, "Q14I": 22.0, "Q14E": 5687.0,
    "Q15A": 2.0, "Q15I": 21.0, "Q15E": 2900.0, "Q16A": 2.0, "Q16I": 21.0, "Q16E": 3669.0,
    "Q17A": 3.0, "Q17I": 21.0, "Q17E": 3139.0, "Q18A": 2.0, "Q18I": 22.0, "Q18E": 3499.0,
    "Q19A": 2.0, "Q19I": 22.0, "Q19E": 5351.0, "Q20A": 2.0, "Q20I": 21.0, "Q20E": 3291.0,
    "Q21A": 2.0, "Q21I": 22.0, "Q21E": 2904.0, "Q22A": 2.0, "Q22I": 21.0, "Q22E": 3228.0,
    "Q23A": 1.0, "Q23I": 21.0, "Q23E": 2792.0, "Q24A": 2.0, "Q24I": 22.0, "Q24E": 4184.0,
    "Q25A": 2.0, "Q25I": 22.0, "Q25E": 6705.0, "Q26A": 3.0, "Q26I": 21.0, "Q26E": 2883.0,
    "Q27A": 3.0, "Q27I": 22.0, "Q27E": 3029.0, "Q28A": 2.0, "Q28I": 22.0, "Q28E": 2824.0,
    "Q29A": 3.0, "Q29I": 21.0, "Q29E": 4011.0, "Q30A": 2.0, "Q30I": 21.0, "Q30E": 5327.0,
    "Q31A": 2.0, "Q31I": 21.0, "Q31E": 3752.0, "Q32A": 2.0, "Q32I": 21.0, "Q32E": 5041.0,
    "Q33A": 2.0, "Q33I": 21.0, "Q33E": 2993.0, "Q34A": 3.0, "Q34I": 22.0, "Q34E": 2653.0,
    "Q35A": 2.0, "Q35I": 22.0, "Q35E": 6499.0, "Q36A": 2.0, "Q36I": 21.0, "Q36E": 2254.0,
    "Q37A": 2.0, "Q37I": 22.0, "Q37E": 4054.0, "Q38A": 2.0, "Q38I": 22.0, "Q38E": 2602.0,
    "Q39A": 2.0, "Q39I": 22.0, "Q39E": 2930.0, "Q40A": 3.0, "Q40I": 21.0, "Q40E": 4629.0,
    "Q41A": 2.0, "Q41I": 21.0, "Q41E": 3052.0, "Q42A": 3.0, "Q42I": 21.0, "Q42E": 4373.0,
    "source": 1.0, "introelapse": 7.0, "testelapse": 213.0, "surveyelapse": 186.0,
    "TIPI1": 4.0, "TIPI2": 5.0, "TIPI3": 5.0, "TIPI4": 6.0, "TIPI5": 5.0,
    "TIPI6": 5.0, "TIPI7": 6.0, "TIPI8": 5.0, "TIPI9": 4.0, "TIPI10": 4.0,
    "VCL1": 1.0, "VCL2": 1.0, "VCL3": 0.0, "VCL4": 1.0, "VCL5": 1.0, "VCL6": 0.0,
    "VCL7": 0.0, "VCL8": 0.0, "VCL9": 0.0, "VCL10": 1.0, "VCL11": 0.0, "VCL12": 0.0,
    "VCL13": 0.0, "VCL14": 1.0, "VCL15": 1.0, "VCL16": 1.0, "education": 3.0,
    "urban": 2.0, "gender": 2.0, "engnat": 2.0, "age": 21.0, "screensize": 1.0,
    "uniquenetworklocation": 1.0, "hand": 1.0, "religion": 10.0, "orientation": 1.0,
    "race": 10.0, "voted": 2.0, "married": 1.0, "familysize": 3.0
}

# Globals
model = None
scaler = None
feature_cols = None
feature_medians = {}

def get_file_path(filename, directories):
    """Safely check multiple directories for a given file and return the first valid path."""
    for directory in directories:
        full_path = os.path.join(directory, filename)
        if os.path.exists(full_path):
            return full_path
    return None

def initialize_app():
    global model, scaler, feature_cols, feature_medians

    # Search in models/ directory relative to project root
    search_dirs = [
        MODELS_DIR,
        ROOT_DIR,
        BASE_DIR,
    ]

    model_path = get_file_path('best_model.pkl', search_dirs)
    scaler_path = get_file_path('scaler.pkl', search_dirs)
    feature_cols_path = get_file_path('feature_cols.pkl', search_dirs)

    try:
        if not model_path or not scaler_path or not feature_cols_path:
            raise FileNotFoundError("One or more model files (.pkl) are missing.")

        model = joblib.load(model_path)
        scaler = joblib.load(scaler_path)
        feature_cols = joblib.load(feature_cols_path)

        print(f"[SUCCESS] Loaded best_model.pkl from: {model_path}")
        print(f"[SUCCESS] Loaded scaler.pkl from: {scaler_path}")
        print(f"[SUCCESS] Loaded feature_cols.pkl from: {feature_cols_path}")
    except Exception as e:
        print(f"[ERROR] Failed to load model files: {e}", file=sys.stderr)
        model = None
        scaler = None
        feature_cols = None

    # data.csv is excluded from Vercel deployment — use fallback medians
    print("[INFO] Using precomputed fallback medians (data.csv excluded from deployment).")
    feature_medians.update(FALLBACK_MEDIANS)

initialize_app()

@app.route('/')
def index():
    """Serves the main application landing/questionnaire page."""
    return render_template('index.html')

@app.route('/api/health', methods=['GET'])
def health():
    """Health check endpoint to verify loaded components."""
    status = {
        "model_loaded": model is not None,
        "scaler_loaded": scaler is not None,
        "features_loaded": feature_cols is not None,
        "medians_initialized": len(feature_medians) > 0,
        "status": "healthy" if (model and scaler and feature_cols) else "degraded"
    }
    return jsonify(status), 200 if status["status"] == "healthy" else 500

@app.route('/api/features', methods=['GET'])
def features():
    """Returns the list of expected model feature columns."""
    if feature_cols:
        return jsonify({"feature_columns": feature_cols}), 200
    else:
        return jsonify({"error": "Feature columns file not loaded"}), 500

@app.route('/api/predict', methods=['POST'])
def predict():
    """Processes frontend answers, imputes missing features, scales them, and yields a prediction."""
    if not model or not scaler or not feature_cols:
        return jsonify({
            "success": False,
            "error": "Machine learning assets are not fully initialized on the server."
        }), 503

    try:
        data = request.get_json(silent=True)
        if not data:
            return jsonify({
                "success": False,
                "error": "Request body must be a valid JSON object."
            }), 400

        errors = []
        user_answers = {}
        for i in range(1, 43):
            q_key = f"Q{i}A"
            if q_key not in data:
                errors.append(f"Missing required field: {q_key}")
            else:
                val = data[q_key]
                try:
                    val_num = float(val)
                    if val_num < 1 or val_num > 4:
                        errors.append(f"{q_key} answer must be between 1 and 4. Got {val}")
                    else:
                        user_answers[q_key] = val_num
                except (ValueError, TypeError):
                    errors.append(f"{q_key} answer must be a valid numeric value. Got {val}")

        if errors:
            return jsonify({
                "success": False,
                "errors": errors,
                "error": "Validation failed for questionnaire inputs."
            }), 400

        full_vector = []
        for col in feature_cols:
            if col in user_answers:
                full_vector.append(user_answers[col])
            else:
                full_vector.append(feature_medians.get(col, FALLBACK_MEDIANS.get(col, 0.0)))

        features_arr = np.array(full_vector).reshape(1, -1)
        scaled_features = scaler.transform(features_arr)
        prediction = int(model.predict(scaled_features)[0])

        class_mapping = {
            0: "Low Risk",
            1: "Medium Risk",
            2: "High Risk"
        }
        predicted_label = class_mapping.get(prediction, "Unknown Risk")

        confidence = 0.0
        probabilities_dict = {}
        if hasattr(model, "predict_proba"):
            probs = model.predict_proba(scaled_features)[0]
            confidence = float(probs[prediction])
            for idx, prob in enumerate(probs):
                label = class_mapping.get(idx, f"Class {idx}")
                probabilities_dict[label] = round(float(prob), 4)
        else:
            confidence = 1.0
            for idx in [0, 1, 2]:
                label = class_mapping.get(idx, f"Class {idx}")
                probabilities_dict[label] = 1.0 if idx == prediction else 0.0

        return jsonify({
            "success": True,
            "class": prediction,
            "label": predicted_label,
            "confidence": round(confidence, 4),
            "probabilities": probabilities_dict
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"An internal error occurred during prediction processing: {str(e)}"
        }), 500

# Expose the WSGI app object for Vercel
# Vercel's Python runtime looks for a variable named `app`
