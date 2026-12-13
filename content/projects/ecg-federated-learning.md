---
image: /images/tiles/heartbeat.svg
title: "ECG Classification with Federated Learning"
summary: "Three clients train one heartbeat classifier together without sharing their ECG data."
status: "Completed in 2023"
stack: ["Python", "TensorFlow", "Keras", "Flower", "Pandas"]
order: 2
---

[View the code on GitHub](https://github.com/vpnashith/ECG-classfication-using-Federted-Learning)

## Problem

Medical data is private, and it is often spread across places that cannot pool it. Federated learning trains a shared model while each client keeps its own data.

## Design

```
                 [Flower server: averages the weights (FedAvg)]
                  ^                  ^                  ^
                  | weights only     |                  |
           [Client 1: 50%]    [Client 2: 30%]    [Client 3: 20%]
              of the data        of the data        of the data
```

Each round, every client trains on its own data for one epoch and sends back only the model weights. The server averages them and sends the new model to all three.

## Setup

- **Model:** a small neural network with two layers of 50 units, sorting heartbeats into 5 classes
- **Training:** 25 rounds, with all three clients in every round
- **Clients:** three separate processes on one machine

## Result

On a separate test set, accuracy rose from **83.2%** after the first round to **95.7%** after round 25.
