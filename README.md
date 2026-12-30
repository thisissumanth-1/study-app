# Study

A small offline study app: schedule, lessons, time log and a doubt pad. It is a static site with no server.

- Every change is saved on the device first. Sync is optional and uses a **private** GitHub repository through the user's own access key.
- Each device writes only its own file (`data/<device>.json`), so two devices can't overwrite each other. The newest version of each record wins.
- The app never stores study data or keys in this public repository.

## Change something
1. Lessons: add `lessons/NN.html`. The first line is `<!-- title | time -->`. Link it from an item in `plan.js`.
2. Schedule: edit `plan.js`. Never change an item's id, because progress is stored under it.
3. Run `python tools/build.py`, commit and push. Devices pick up the new version the second time they open the app online.

## Tools
- Questions live in the private data, not here. `tools/doubts.py ask` loads them and `review` answers them; no new app version is needed.
- `tools/doubts.py`: read all activity, answer doubts and save chat doubts, using the private repository.
- `tools/install-reminders.ps1`: daily Windows reminders. Put the app's address in `app-url.txt` to make them open it.
