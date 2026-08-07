import re
import xml.etree.ElementTree as ET
import requests
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__, static_folder='static', template_folder='templates')

PRIMARY_FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
FALLBACK_FEED_URL = "https://cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_raw_xml():
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/xml, text/xml, */*'
    }
    for url in [PRIMARY_FEED_URL, FALLBACK_FEED_URL]:
        try:
            resp = requests.get(url, headers=headers, timeout=12)
            if resp.status_code == 200 and resp.text.strip():
                return resp.text
        except Exception as e:
            print(f"Error fetching from {url}: {e}")
    return None

def parse_release_notes(xml_data):
    if not xml_data:
        return [], None
    
    # Strip atom namespace prefix for easier parsing or handle namespace
    try:
        root = ET.fromstring(xml_data)
    except Exception as parse_err:
        print(f"XML parse error: {parse_err}")
        return [], None

    # Namespace dict
    ns = {'atom': 'http://www.w3.org/2005/Atom'}

    updated_elem = root.find('atom:updated', ns)
    feed_updated = updated_elem.text if updated_elem is not None else None

    notes = []
    item_counter = 0

    entries = root.findall('atom:entry', ns)
    for entry in entries:
        title_elem = entry.find('atom:title', ns)
        date_str = title_elem.text.strip() if title_elem is not None else "Unknown Date"

        updated_elem = entry.find('atom:updated', ns)
        iso_date = updated_elem.text.strip() if updated_elem is not None else ""

        link_elem = entry.find('atom:link', ns)
        link_href = link_elem.attrib.get('href', 'https://cloud.google.com/bigquery/docs/release-notes') if link_elem is not None else 'https://cloud.google.com/bigquery/docs/release-notes'

        content_elem = entry.find('atom:content', ns)
        if content_elem is None or not content_elem.text:
            continue

        raw_html = content_elem.text

        # Parse internal sub-sections within the entry HTML (h3 + p block)
        soup = BeautifulSoup(raw_html, 'html.parser')
        
        # We find all h3 elements or paragraphs
        h3_tags = soup.find_all('h3')

        if h3_tags:
            for h3 in h3_tags:
                category = h3.get_text(strip=True) or "General"
                
                # Gather content paragraphs until next h3
                p_nodes = []
                curr = h3.next_sibling
                while curr and getattr(curr, 'name', None) != 'h3':
                    if hasattr(curr, 'name') and curr.name in ['p', 'ul', 'ol', 'div', 'blockquote']:
                        p_nodes.append(str(curr))
                    elif isinstance(curr, str) and curr.strip():
                        p_nodes.append(f"<p>{curr.strip()}</p>")
                    curr = curr.next_sibling
                
                html_block = "".join(p_nodes) if p_nodes else f"<p>{soup.get_text()}</p>"
                
                # Extract clean text for tweeting
                block_soup = BeautifulSoup(html_block, 'html.parser')
                plain_text = block_soup.get_text(separator=' ', strip=True)

                # Determine launch stage (GA / Preview / Deprecated)
                stage = "GA"
                text_upper = plain_text.upper()
                if "PREVIEW" in text_upper:
                    stage = "Preview"
                elif "EXPERIMENTAL" in text_upper:
                    stage = "Experimental"
                elif "DEPRECATED" in text_upper:
                    stage = "Deprecated"

                item_counter += 1
                notes.append({
                    "id": f"bq-note-{item_counter}",
                    "date": date_str,
                    "iso_date": iso_date,
                    "category": category,
                    "stage": stage,
                    "content_html": html_block,
                    "content_text": plain_text,
                    "link": link_href
                })
        else:
            # Fallback if no h3 structure
            plain_text = soup.get_text(separator=' ', strip=True)
            item_counter += 1
            notes.append({
                "id": f"bq-note-{item_counter}",
                "date": date_str,
                "iso_date": iso_date,
                "category": "General",
                "stage": "GA",
                "content_html": raw_html,
                "content_text": plain_text,
                "link": link_href
            })

    return notes, feed_updated

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    raw_xml = fetch_raw_xml()
    if not raw_xml:
        return jsonify({
            "status": "error",
            "message": "Failed to fetch BigQuery release notes RSS feed from Google Cloud."
        }), 502

    notes, feed_updated = parse_release_notes(raw_xml)
    
    # Extract unique categories
    categories = sorted(list(set(n['category'] for n in notes)))

    return jsonify({
        "status": "success",
        "updated_at": feed_updated,
        "total_count": len(notes),
        "categories": categories,
        "notes": notes
    })

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
