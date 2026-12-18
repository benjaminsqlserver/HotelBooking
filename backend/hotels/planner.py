"""Trip planner chat.

Uses Claude when ANTHROPIC_API_KEY is set; otherwise a rule-based planner answers from
the hotel catalogue so the feature still works in demos and tests.
"""
import logging
import re

from django.conf import settings

from .models import Hotel

log = logging.getLogger(__name__)
HOTEL_MARKER = re.compile(r'\[\[hotel:([a-z0-9-]+)\]\]')

CITY_IDEAS = {
    'paris': ['Louvre Museum & Tuileries Garden', 'Eiffel Tower at sunset', 'Montmartre and Sacré-Cœur', 'Seine river cruise', 'Le Marais food walk'],
    'london': ['British Museum', 'Tower of London & Tower Bridge', 'Borough Market lunch', 'West End show', 'Hyde Park & Notting Hill'],
    'new york': ['Central Park', 'Metropolitan Museum of Art', 'Brooklyn Bridge walk', 'Top of the Rock at dusk', 'Chelsea Market & the High Line'],
    'tokyo': ['Senso-ji Temple in Asakusa', 'Shibuya Crossing', 'Tsukiji Outer Market breakfast', 'Meiji Shrine & Harajuku', 'teamLab Planets'],
    'barcelona': ['Sagrada Família', 'Park Güell', 'Gothic Quarter tapas crawl', 'Barceloneta beach', 'Montjuïc sunset'],
    'rome': ['Colosseum & Roman Forum', 'Vatican Museums & Sistine Chapel', 'Trevi Fountain & Pantheon', 'Trastevere dinner', 'Villa Borghese'],
    'dubai': ['Burj Khalifa observation deck', 'Desert safari', 'Dubai Mall & fountain show', 'Old Dubai souks by abra', 'Jumeirah beach'],
    'cape town': ['Table Mountain cable car', 'Cape Point drive', 'V&A Waterfront', 'Boulders Beach penguins', 'Constantia wine tasting'],
    'lagos': ['Lekki Conservation Centre canopy walk', 'Nike Art Gallery', 'Tarkwa Bay beach', 'Freedom Park', 'Victoria Island food tour'],
    'sydney': ['Sydney Opera House tour', 'Bondi to Coogee coastal walk', 'Harbour Bridge climb', 'Manly ferry', 'The Rocks markets'],
}


def _catalogue():
    rows = []
    for h in Hotel.objects.filter(is_active=True).prefetch_related('room_types'):
        prices = [float(r.price_per_night) for r in h.room_types.all()]
        rows.append({
            'slug': h.slug, 'name': h.name, 'city': h.city, 'country': h.country,
            'stars': h.star_rating, 'rating': float(h.guest_rating),
            'from': min(prices) if prices else None, 'amenities': h.amenities,
        })
    return rows


def _system_prompt(catalogue):
    lines = [
        f"- {c['name']} [[hotel:{c['slug']}]] — {c['city']}, {c['country']}; {c['stars']}★, guest rating {c['rating']}; "
        f"from ${c['from']:.0f}/night; amenities: {', '.join(c['amenities'])}"
        for c in catalogue
    ]
    return (
        "You are the trip planner for StayScape, a hotel booking site. Help travellers plan trips: suggest "
        "day-by-day itineraries, neighbourhoods, budgets and which of OUR hotels to book. Keep replies concise "
        "and use short markdown lists. Only recommend hotels from the catalogue below; when you mention one, "
        "write its name immediately followed by its marker exactly as shown, e.g. 'Hotel Name [[hotel:slug]]'. "
        "If the traveller wants a city we have no hotels in, say so and suggest the closest city we cover. "
        "Never invent prices; use the 'from' prices given.\n\nHotel catalogue:\n" + '\n'.join(lines)
    )


def _claude_reply(messages, catalogue):
    import anthropic
    client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    response = client.beta.messages.create(
        model=settings.ANTHROPIC_MODEL,
        max_tokens=4000,
        betas=['server-side-fallback-2026-07-01'],
        fallbacks='default',
        output_config={'effort': 'low'},
        system=_system_prompt(catalogue),
        messages=messages,
    )
    if response.stop_reason == 'refusal':
        return "Sorry, I can't help with that request. Ask me about destinations, itineraries or hotels."
    return ''.join(b.text for b in response.content if b.type == 'text')


def _fallback_reply(messages, catalogue):
    text = messages[-1]['content'].lower()
    history = ' '.join(m['content'].lower() for m in messages if m['role'] == 'user')
    cities = sorted({c['city'] for c in catalogue})
    city = next((c for c in cities if c.lower() in text), None) or next((c for c in cities if c.lower() in history), None)
    days_match = re.search(r'(\d+)\s*(?:day|night)', text) or re.search(r'(\d+)\s*(?:day|night)', history)
    days = min(int(days_match.group(1)), 7) if days_match else 3
    budget_match = re.search(r'\$\s?(\d+)', text) or re.search(r'(\d+)\s*(?:usd|dollars)', text)
    budget = int(budget_match.group(1)) if budget_match else None

    if not city:
        return (
            "I'd love to help plan your trip! Tell me **where** you'd like to go, **how many days**, and your "
            "**nightly budget**, and I'll suggest an itinerary and hotels.\n\nWe currently have hotels in: "
            + ', '.join(cities) + '.'
        )

    options = [c for c in catalogue if c['city'] == city]
    if budget:
        within = [c for c in options if c['from'] is not None and c['from'] <= budget]
        options = within or sorted(options, key=lambda c: c['from'] or 0)[:1]
    options.sort(key=lambda c: -c['rating'])
    ideas = CITY_IDEAS.get(city.lower(), ['Old town walking tour', 'Local food market', 'Top-rated museum', 'Sunset viewpoint', 'Neighbourhood café hopping'])

    out = [f"Here's a **{days}-day plan for {city}**:\n"]
    for d in range(days):
        out.append(f"- **Day {d + 1}:** {ideas[d % len(ideas)]}")
    out.append('\n**Where to stay:**')
    for c in options[:3]:
        out.append(f"- {c['name']} [[hotel:{c['slug']}]] — {c['stars']}★, rated {c['rating']}, from ${c['from']:.0f}/night")
    if budget:
        out.append(f"\nI've kept to your budget of about ${budget}/night where possible.")
    out.append('\nWant me to adjust the pace, add restaurants, or check another city?')
    return '\n'.join(out)


def plan_trip(messages):
    """Return {'reply', 'hotels', 'engine'} for a list of {'role','content'} chat messages."""
    catalogue = _catalogue()
    engine = 'claude' if settings.ANTHROPIC_API_KEY else 'built-in'
    reply = None
    if engine == 'claude':
        try:
            reply = _claude_reply(messages, catalogue)
        except Exception:  # network/auth problems: degrade gracefully
            log.exception('Claude trip planner failed; using built-in planner')
            engine = 'built-in'
    if reply is None:
        reply = _fallback_reply(messages, catalogue)

    slugs = list(dict.fromkeys(HOTEL_MARKER.findall(reply)))
    hotels = {h.slug: h for h in Hotel.objects.filter(slug__in=slugs).prefetch_related('room_types')}
    clean = HOTEL_MARKER.sub('', reply).replace(' —', ' —').replace('  ', ' ')
    return {'reply': clean.strip(), 'hotels': [hotels[s] for s in slugs if s in hotels], 'engine': engine}
