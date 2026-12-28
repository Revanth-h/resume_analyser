import sys
import traceback
import nltk

print("Testing NLTK downloads...")
for pkg in ["punkt", "stopwords", "averaged_perceptron_tagger", "wordnet"]:
    print(f"Downloading {pkg}...")
    try:
        nltk.download(pkg, quiet=True)
        print(f"Downloaded {pkg}")
    except Exception as e:
        print(f"Error downloading {pkg}:", e)
        traceback.print_exc()

print("NLTK DOWNLOADS COMPLETE")
