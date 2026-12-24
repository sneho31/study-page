# Operating Systems: CPU scheduling (14 slides, an outline in our own words)

## 1
CPU scheduling. Title slide.

## 2 Basic ideas
With multiprogramming the CPU is rarely idle. A process switches between a CPU burst and an I/O burst. The scheduler takes the next process from the ready queue.

## 3 What to measure
- CPU utilization
- Throughput
- Turnaround time
- Waiting time
- Response time

## 4 Preemptive and nonpreemptive
Nonpreemptive: a process runs until it is done. Preemptive: it can lose the CPU before that.

## 5 FCFS
P1 = 12, P2 = 3, P3 = 3. They arrive in the order P1, P2, P3.
[chart] P1 0-12, P2 12-15, P3 15-18. Average waiting time = 9.

## 6 FCFS, another order
P2, P3, P1. Average waiting time = 3. Convoy effect.

## 7 SJF
Look at the next CPU burst of every process and run the shortest. SJF is optimal.

## 8 SJF example
P1 = 5, P2 = 7, P3 = 2, P4 = 4, all at time 0.
[chart] P3 0-2, P4 2-6, P1 6-11, P2 11-18. Average waiting time = 4.75.

## 9 Preemptive SJF (SRTF)
P1 arrives 0, burst 8. P2 arrives 1, burst 3. P3 arrives 2, burst 1. P4 arrives 4, burst 5.
[chart] P1 0-1, P2 1-2, P3 2-3, P2 3-5, P4 5-10, P1 10-17.
Average waiting time = (9 + 1 + 0 + 1) / 4 = 3.25.

## 10 Round Robin
Every process gets a short turn, the time quantum. With n processes and quantum q, each one gets 1/n of the CPU, at most q at a time.

## 11 Round Robin example, q = 3
P1 = 7, P2 = 3, P3 = 5, all at time 0.
[chart] P1 0-3, P2 3-6, P3 6-9, P1 9-12, P3 12-14, P1 14-15.

## 12 Quantum
q large: like FIFO. q small: too much overhead.

## 13 Priority scheduling
The highest priority runs first (the smallest number is the highest priority). Problem: starvation. Solution: aging.

## 14
Questions?
