---
layout: null
---
{%- comment -%} Site search entries for assets/main.js: pages by hand, apps, tools and libraries from _data/apps.yml. {%- endcomment -%}
{%- assign apps = site.data.apps | where_exp: "a", "a.section == nil" -%}
{%- assign tools = site.data.apps | where: "section", "tool" -%}
{%- assign libs = site.data.apps | where: "section", "library" -%}
window.SITE_INDEX = [
  { "title": "Home", "description": "Icenux — software with a cool edge", "url": "/", "type": "Page", "group": "Pages", "icon": "home" },
  { "title": "What it’s about", "description": "Terminal tools, light on the system, installable and verifiable", "url": "/#what-we-do", "type": "Section", "group": "Pages", "icon": "sparkle" },
  { "title": "Apps", "description": "{% for app in apps %}{{ app.name }}{% unless forloop.last %}, {% endunless %}{% endfor %} — the Icenux lineup", "url": "/apps/", "type": "Page", "group": "Pages", "icon": "layers" },
  { "title": "Tools", "description": "{% for tool in tools %}{{ tool.name }}{% unless forloop.last %}, {% endunless %}{% endfor %} — small scripts and terminal utilities", "url": "/tools/", "type": "Page", "group": "Pages", "icon": "layers" },
  { "title": "Libraries", "description": "{% for lib in libs %}{{ lib.name }}{% unless forloop.last %}, {% endunless %}{% endfor %} — reusable code for your own projects", "url": "/libraries/", "type": "Page", "group": "Pages", "icon": "layers" }
  {%- for app in site.data.apps -%}
  {%- capture dl %}{{ app.download_desc }} ({{ app.version }}){% endcapture -%},
  { "title": {{ app.name | jsonify }}, "description": {{ app.search_desc | jsonify }}, "url": {{ app.url | jsonify }}, "type": "{% if app.section == 'library' %}Library{% elsif app.section == 'tool' %}Tool{% else %}App{% endif %}", "group": "{% if app.section == 'library' %}Libraries{% elsif app.section == 'tool' %}Tools{% else %}Apps{% endif %}", "icon": {{ app.search_icon | jsonify }} },
  { "title": {{ app.download_title | jsonify }}, "description": {{ dl | jsonify }}, "url": "{{ app.url }}#download", "type": "Download", "group": "{% if app.section == 'library' %}Libraries{% elsif app.section == 'tool' %}Tools{% else %}Apps{% endif %}", "icon": "download" }
  {%- endfor %}
];
