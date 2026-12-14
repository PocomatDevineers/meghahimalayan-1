"""
Measure actual installed size of Python packages for Vercel bundle size estimation.
"""
import subprocess
import os
import sys
from pathlib import Path

def get_dir_size(path):
    """Get directory size in MB"""
    total = 0
    try:
        for entry in os.scandir(path):
            if entry.is_file(follow_symlinks=False):
                total += entry.stat().st_size
            elif entry.is_dir(follow_symlinks=False):
                total += get_dir_size(entry.path)
    except (PermissionError, FileNotFoundError):
        pass
    return total / (1024 * 1024)  # Convert to MB

def measure_package_sizes(site_packages_path):
    """Measure size of each installed package"""
    packages = {}
    
    for item in Path(site_packages_path).iterdir():
        if item.is_dir() and not item.name.startswith('_'):
            size_mb = get_dir_size(str(item))
            if size_mb > 0.1:  # Only report packages > 0.1 MB
                packages[item.name] = size_mb
    
    return packages

if __name__ == "__main__":
    # Get site-packages path
    import site
    site_packages = site.getsitepackages()[0]
    
    print(f"Measuring packages in: {site_packages}")
    print("=" * 70)
    
    packages = measure_package_sizes(site_packages)
    
    # Sort by size descending
    sorted_packages = sorted(packages.items(), key=lambda x: x[1], reverse=True)
    
    total_size = 0
    print(f"{'Package':<40} {'Size (MB)':>12}")
    print("-" * 70)
    
    for pkg, size in sorted_packages:
        print(f"{pkg:<40} {size:>12.2f}")
        total_size += size
    
    print("=" * 70)
    print(f"{'TOTAL SIZE':<40} {total_size:>12.2f} MB")
    print(f"\nVercel 500 MB limit: {'✅ UNDER' if total_size < 500 else '❌ EXCEEDS'} ({total_size:.0f}/500 MB)")
