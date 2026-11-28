"""Extract the crash-test figure data from a distributed-log chaos result.

Usage: python3 scripts/chaos_data.py <bench-chaos-*.json> assets/chaos-data.js
Keeps the summary, every trial's headline numbers, and full timelines for
three representative trials: a leader crash that forced a truncation, a
typical leader crash, and a follower crash.
"""
import json, sys

src, dst = sys.argv[1], sys.argv[2]
rep = json.load(open(src))
c = rep["chaos"]
trials = c["trials"]

def med(xs):
    xs = sorted(xs)
    return xs[len(xs) // 2]

leaders = [t for t in trials if t["kind"] == "leader"]
followers = [t for t in trials if t["kind"] == "follower"]
m = med([t["first_ack_after_kill_ms"] for t in leaders])
typical = min((t for t in leaders if t["truncated_records"] == 0), key=lambda t: abs(t["first_ack_after_kill_ms"] - m))
trunc = max(leaders, key=lambda t: t["truncated_records"])
mf = med([t["first_ack_after_kill_ms"] for t in followers])
foll = min(followers, key=lambda t: abs(t["first_ack_after_kill_ms"] - mf))

keep = ("kind", "killed", "new_leader", "first_ack_after_kill_ms", "leader_change_ms", "restart_ms",
        "truncate_ms", "truncated_records", "rejoin_isr_ms", "states", "bucket_ms", "bucket_start_ms", "acks_per_bucket")
def full(t, label):
    d = {k: t.get(k, 0) for k in keep}
    d["label"] = label
    d["trial"] = trials.index(t) + 1
    return d

shown = [full(typical, "leader crash")]
if trunc["truncated_records"] > 0:
    shown.append(full(trunc, "leader crash with truncation"))
shown.append(full(foll, "follower crash"))

out = {
    "date": rep["date"], "command": rep["command"], "note": rep["note"],
    "summary": {k: c[k] for k in ("controller_session_timeout_ms", "concurrent_producers", "leader_kills", "follower_kills",
                                  "acked_writes", "lost_acked_writes", "duplicate_records", "records_in_log", "truncations",
                                  "truncated_records", "replica_logs_byte_identical", "median_first_ack_after_leader_kill_ms",
                                  "max_first_ack_after_leader_kill_ms", "median_rejoin_after_restart_ms", "duration_sec")},
    "all": [[t["kind"][0], round(t["first_ack_after_kill_ms"]), t["truncated_records"], round(t["rejoin_isr_ms"] - t["restart_ms"])] for t in trials],
    "shown": shown,
}
open(dst, "w").write("window.CHAOS = " + json.dumps(out, separators=(",", ":")) + ";\n")
print(len(open(dst).read()), "bytes;", [s["label"] + " #" + str(s["trial"]) for s in shown])
