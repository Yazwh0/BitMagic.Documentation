---
layout: home
title: Examples
permalink: /examples/
description: Example projects that each show off a different part of BitMagic.
---

# Examples

The [BitMagic.Examples](https://github.com/Yazwh0/BitMagic.Examples) repository has a set of small projects, each showing a different BitMagic feature. Most are ready to go: open the folder in VSCode and press `F5`. A few need some setup first, so check the example's page.

Clone it with submodules, as some examples pull in other repositories:

```text
git clone --recurse-submodules https://github.com/Yazwh0/BitMagic.Examples.git
```

{% comment %}
The list and the example pages are generated from the READMEs in BitMagic.Examples
by tools/examples/sync.mjs. Edit the README, then re-run the script. The group
headings come from each example's `group` in sync.mjs.
{% endcomment %}
{% assign groups = site.data.examples | group_by: "group" %}
{% for group in groups %}
## {{ group.name }}

{: .example-list}
{% for example in group.items -%}
- [{{ example.title }}]({{ example.url }})
  {{ example.description }}
{% endfor %}
{% endfor %}
