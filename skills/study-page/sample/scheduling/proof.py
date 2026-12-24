"""Works out every number the guide asks for a second time, without looking at the lessons.
Written differently on purpose: the lessons jump from event to event, this one moves the clock forward by 1."""

def run(jobs, rule, q=0):
    """jobs: [(name, arrives, burst)]. Returns the process on the CPU in every unit of time."""
    left, chart, queue, now, used, t = {n: b for n, a, b in jobs}, [], [], None, 0, 0
    burst = dict(left)
    while any(left.values()):
        queue += [n for n, a, b in jobs if a == t]
        if now and (left[now] == 0 or (rule == 'rr' and used == q)):
            if left[now]: queue.append(now)          # arrivals of this moment are already in the queue
            now = None
        if rule == 'srtf' and now and queue and min(left[n] for n in queue) < left[now]: queue.append(now); now = None
        if not now and queue:
            now = min(queue, key=lambda n: left[n]) if rule == 'srtf' else min(queue, key=lambda n: burst[n]) if rule == 'sjf' else queue[0]
            queue.remove(now); used = 0
        if now: left[now] -= 1; used += 1
        chart.append(now); t += 1
    return chart

def end(chart, n): return len(chart) - chart[::-1].index(n)
def waits(jobs, chart): return {n: end(chart, n) - a - b for n, a, b in jobs}
def average(jobs, chart): w = waits(jobs, chart); return sum(w.values()) / len(w)

T = [('P1', 0, 5), ('P2', 1, 3), ('P3', 3, 1)]; t = run(T, 'fcfs')
F = [('P1', 0, 12), ('P2', 0, 3), ('P3', 0, 3)]; f = run(F, 'fcfs')
S = [('P1', 0, 8), ('P2', 1, 3), ('P3', 2, 1), ('P4', 4, 5)]; s = run(S, 'srtf')          # slide 9
A = [('P1', 0, 7), ('P2', 2, 4), ('P3', 4, 1)]; a = run(A, 'srtf')
R = [('P1', 0, 7), ('P2', 0, 3), ('P3', 0, 5)]; r = run(R, 'rr', 3); r0 = run(R, 'fcfs')   # slide 11
E = [('P1', 0, 6), ('P2', 1, 4), ('P3', 3, 2)]; e = run(E, 'rr', 3)
X = [('P1', 0, 5), ('P2', 2, 4), ('P3', 4, 3)]; x = run(X, 'rr', 2)

ANSWERS = {
    'times-2': 15 - 4 - 2,
    'times-3': 3 - 1,
    'times-4 P2 Ends': end(t, 'P2'), 'times-4 P2 Waits': waits(T, t)['P2'],
    'times-4 P3 Ends': end(t, 'P3'), 'times-4 P3 Waits': waits(T, t)['P3'], 'times-4 Average Waits': average(T, t),
    'fcfs-2 P2 waits': waits(F, f)['P2'], 'fcfs-2 P3 waits': waits(F, f)['P3'], 'fcfs-2 Average': average(F, f),
    'sjf-2': (0 + 7) - (0 + 2),
    'sjf-7 P2 Waits': waits(S, s)['P2'], 'sjf-7 P3 Waits': waits(S, s)['P3'], 'sjf-7 P4 Waits': waits(S, s)['P4'], 'sjf-7 Average Waits': average(S, s),
    **{f'sjf-8 {n} ends': end(a, n) for n in ('P1', 'P2', 'P3')}, 'sjf-8 Average wait': average(A, a),
    'rr-2': r0.index('P3'),
    'rr-6 P2 Ends': end(r, 'P2'), 'rr-6 P2 Waits': waits(R, r)['P2'], 'rr-6 P3 Ends': end(r, 'P3'), 'rr-6 P3 Waits': waits(R, r)['P3'], 'rr-6 Average Waits': average(R, r),
    **{f'rr-7 {n} ends': end(e, n) for n in ('P1', 'P2', 'P3')}, 'rr-7 Average wait': average(E, e),
}

# numbers that are shown but not asked: averages on the slides, the exam answers
assert average(F, f) == 9 and average([F[1], F[2], F[0]], run([F[1], F[2], F[0]], 'fcfs')) == 3                   # slides 5 and 6
Q = [('P1', 0, 5), ('P2', 0, 7), ('P3', 0, 2), ('P4', 0, 4)]; assert average(Q, run(Q, 'sjf')) == 4.75 and average(Q, run(Q, 'fcfs')) == 7.75   # slide 8
assert average(S, s) == 2.75 != 3.25                                                                               # slide 9 is wrong
assert (waits(X, x), average(X, x)) == ({'P1': 6, 'P2': 4, 'P3': 5}, 5)                                            # exam question 1
C = [('P1', 0, 6), ('P2', 0, 3), ('P3', 0, 8), ('P4', 0, 4)]; assert average(C, run(C, 'fcfs')) == 8 and average(C, run(C, 'sjf')) == 5.75   # exam question 2
assert average(R, r0) == 17 / 3 or round(average(R, r0), 2) == 5.67
