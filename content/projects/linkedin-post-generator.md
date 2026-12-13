---
image: /images/tiles/post.svg
title: "LinkedIn Post Generator"
summary: "A Streamlit app that uses an LLM to write LinkedIn posts in a chosen author's style."
status: "Personal project"
stack: ["Python", "Streamlit", "LangChain", "Groq", "Pandas", "Poetry"]
order: 1
---

[View the code on GitHub](https://github.com/vpnashith/linked_in_poset_generator)

## Problem

A generic AI-written post does not sound like any particular person or organisation. This app writes a new post using earlier posts in the chosen style as examples.

## What you can choose

- Author style
- Title (topic)
- Length: short, medium or long
- Language: English or Hinglish

## Design

```
Preparing the data
[Source posts] -> [LLM adds line count, language, tags] -> [Similar tags merged] -> [Processed JSON]

Writing a post
[Your choices] -> [Matching examples] -> [Prompt] -> [LLM on Groq] -> [New post]
```

## Key decisions

- **Few-shot prompting instead of training a model.** Up to three matching posts go into the prompt as style examples.
- **The LLM prepares the data.** It reads each post's language and topics, so they are not tagged by hand.
- **Similar tags are merged,** so that "Job Hunting" and "Jobseekers" count as one topic.
- **Llama 3.1 8B Instant on Groq** generates the text.

## Next

Add more real-world posts, so the style matching improves.
