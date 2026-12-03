import time, subprocess, sys
while True:
    r = subprocess.run(['pgrep', '-f', 'ozon_sync_full.py'], capture_output=True, text=True)
    if r.returncode != 0:
        print('prev sync finished'); break
    time.sleep(10)
print('starting fin report feed')
