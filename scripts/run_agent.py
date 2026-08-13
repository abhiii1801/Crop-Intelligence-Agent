import sys
import os
import argparse
from dotenv import load_dotenv

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from agent.core import run_agent

def main():
    load_dotenv()
        
    parser = argparse.ArgumentParser(description="Run the Crop Intelligence LangGraph Agent")
    parser.add_argument(
        "query", 
        type=str, 
        nargs="?", 
        default="I have a field F095. Predict the yield for next season and tell me what to do about yellowing leaves.",
        help="The query to send to the agent."
    )
    
    args = parser.parse_args()
    
    print(f"Query: {args.query}\n")
    print("Agent is thinking...\n" + "-"*40)
    
    response = run_agent(args.query)
    
    print("\n" + "-"*40)
    print("Final Answer:\n")
    print(response)

if __name__ == "__main__":
    main()
