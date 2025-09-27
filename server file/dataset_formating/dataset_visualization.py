from datasets import load_dataset
from huggingface_hub import login
import matplotlib.pyplot as plt
import pandas as pd
import numpy as np
import os
from matplotlib.colors import LinearSegmentedColormap

# Login to Hugging Face
auth_token = os.getenv("HUGGING_FACE_TOKEN")
if not auth_token:
    raise ValueError("HUGGING_FACE_TOKEN environment variable not set")
login(auth_token)

# Load both datasets
original_dataset_name = "rohit103/emotion_max_500"
processed_dataset_name = "Daksh1/emotion_max_500_with_instructions"

print(f"Loading original dataset: {original_dataset_name}")
original_dataset = load_dataset(original_dataset_name)

print(f"Loading processed dataset: {processed_dataset_name}")
processed_dataset = load_dataset(processed_dataset_name)

# Function to create a visualization of a single dataset
def create_dataset_image(dataset, dataset_name, output_filename, split="train"):
    # Get the first two examples
    examples = dataset[split].select(range(2))
    
    # Get column names
    columns = list(examples.features.keys())
    
    # Convert to pandas for easier visualization
    df = pd.DataFrame(examples)
    
    # Create the figure with a nice background
    plt.figure(figsize=(10, 6))
    ax = plt.gca()
    ax.axis('off')
    
    # Set a nice background color
    fig = plt.gcf()
    fig.patch.set_facecolor('#f5f5f5')
    
    # Create a custom colormap for the table
    colors = ['#e6f2ff', '#d9e6ff']
    cmap = LinearSegmentedColormap.from_list('custom_cmap', colors, N=2)
    
    # Format data for display (truncate long text)
    def format_cell(cell):
        if isinstance(cell, str) and len(cell) > 50:
            return cell[:47] + "..."
        return str(cell)
    
    # Prepare table data
    table_data = []
    # Add header row
    table_data.append(columns)
    # Add data rows
    for i in range(len(df)):
        row_data = [format_cell(df.iloc[i][col]) for col in columns]
        table_data.append(row_data)
    
    # Calculate column widths based on content
    col_widths = []
    for col_idx in range(len(columns)):
        max_width = max(len(str(table_data[row_idx][col_idx])) for row_idx in range(len(table_data)))
        col_widths.append(min(max(0.1, max_width * 0.015), 0.5))  # Scale width but keep within reasonable bounds
    
    # Create table with improved styling
    table = ax.table(
        cellText=table_data[1:],  # Data rows
        colLabels=table_data[0],  # Header row
        loc='center',
        cellLoc='left',
        colWidths=col_widths
    )
    
    # Style the table
    table.auto_set_font_size(False)
    table.set_fontsize(11)
    table.scale(1, 1.8)
    
    # Color the header row
    for j, key in enumerate(columns):
        cell = table[0, j]
        cell.set_facecolor('#4472C4')
        cell.set_text_props(color='white', fontweight='bold')
    
    # Alternate row colors for better readability
    for i in range(len(df)):
        for j in range(len(columns)):
            cell = table[i+1, j]
            cell.set_facecolor(colors[i % 2])
    
    # Add a title with improved styling
    plt.title(f"{dataset_name}", fontsize=16, fontweight='bold', pad=20)
    
    # Add a subtle border around the figure
    plt.box(on=True)
    ax.patch.set_edgecolor('#dddddd')
    ax.patch.set_linewidth(1)
    
    # Adjust layout and save with high quality
    plt.tight_layout(pad=2.0)
    plt.savefig(output_filename, dpi=300, bbox_inches='tight', facecolor=fig.get_facecolor())
    print(f"Visualization saved as '{output_filename}'")

# Create separate visualizations for each dataset
create_dataset_image(original_dataset, "Original Dataset: rohit103/emotion_max_500", 'original_dataset.png')
create_dataset_image(processed_dataset, "Processed Dataset: Daksh1/emotion_max_500_with_instructions", 'processed_dataset.png') 