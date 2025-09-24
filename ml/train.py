import re
import numpy as np
import pandas as pd
from pathlib import Path
from joblib import dump, load
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, accuracy_score, confusion_matrix


pathFile = Path(__file__).parent
csvPath = pathFile / 'chatDataset3.csv'
modelPath = pathFile / 'sentiment_model.joblib'
labelMap = {0: "negative", 1: "neutral", 2: "positive"}
df = pd.read_csv(csvPath)
df = df.dropna(subset=["review","score"]).copy()

print(df['score'])
def clean(s):
    s = str(s)
    s = s.lower()
    s = s.replace("n't", " not").replace("'ve", " have").replace("'m", " am")
    s = re.sub(r"[^a-z']", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s
def map_label3(x):
    x = float(x)
    if x <= 2:
        return 0 
    if x == 3: 
        return 1  
    return 2     

df["y"] = df["score"].map(map_label3).astype(int)
y = df["y"].values
X = df["review"].astype(str).values

Xtrain, Xtest, ytrain, ytest = train_test_split(X, y, test_size=0.2, random_state=42)

pipe = Pipeline([
    ('tfidf', TfidfVectorizer()),
    ('clf', LogisticRegression(max_iter=1000, class_weight='balanced'))
])
pipe.fit(Xtrain, ytrain)
dump({"pipe":pipe, "labelMap": labelMap}, modelPath)
preds = pipe.predict(Xtest)
print(classification_report(ytest, preds))
acc = accuracy_score(ytest, preds)
print(f"Accuracy: {acc:.3f}")   

cm = confusion_matrix(ytest, preds, labels=[0,1,2])
cmDf = pd.DataFrame(cm, index=["neg","neu","pos"], columns=["neg","neu","pos"])
print("\nConfusion Matrix:\n", cmDf)

# per-class accuracy (recall) quick view
perClassAcc = (cm.diagonal() / cm.sum(axis=1).clip(min=1))
print("\nPer-class recall (neg,neu,pos):", perClassAcc)