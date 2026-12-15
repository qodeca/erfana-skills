# Physio bookings

Appointment booking for a physiotherapy practice with 9 therapists and about 350 appointments a week. Python 3.11, standard library only, SQLite.

- `clinic/appointments.py` – book, reschedule, cancel.
- Runs on one small VM (systemd service). Deploys restart the service every night at about 01:00, which takes a minute or two.
- Tests: `python3 -m unittest discover -s tests`.
