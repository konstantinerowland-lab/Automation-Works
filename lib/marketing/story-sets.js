/**
 * The drawn scenes ("sets") a story scene can play in front of, so the picture shows what the line is
 * about. The scriptwriter picks one per scene; older scripts get one from their words (pickSet). Each
 * id is drawn in code in video/src/sets/ (the test checks both lists match). The world_* ids are the
 * illustrated street itself (World.tsx), framed on one of its four places.
 */
export const STORY_SETS = [
  // The street (World.tsx).
  { id: 'world_business', group: 'world', title: "the business on the street, its front opened up like a dollhouse to show the staff at work", words: '' },
  { id: 'world_home', group: 'world', title: "the customer's house on the street, opened up to show them inside", words: '' },
  { id: 'world_street', group: 'world', title: 'the whole street: the business, houses, traffic going by', words: '\\b(street|neighbou?rhood|main street|traffic)\\b' },
  { id: 'world_site', group: 'world', title: 'a job site at the end of the street: crane, excavator, fence', words: '' },

  // At the customer's home.
  { id: 'backyard_dig', group: 'home', title: 'a backyard dug up: trench, a half-built retaining wall of blocks, a mini excavator, the homeowner looking on', words: '\\b(backyard|back yard|retaining wall|landscap\\w*|patio|garden|yard (is )?dug|dug up|excavat\\w*|interlock\\w*|deck)\\b' },
  { id: 'couch_phone', group: 'home', title: 'someone on the couch in the living room scrolling their phone, TV glowing', words: '\\b(couch|sofa|living room|scroll\\w*|tv|watching)\\b' },
  { id: 'kitchen_table', group: 'home', title: 'someone at the kitchen table with a laptop, papers and coffee', words: '\\b(kitchen table|dining table|laptop|bills|paperwork at home)\\b' },
  { id: 'bed_phone', group: 'home', title: 'someone in bed at night lit by their phone', words: '\\b(in bed|bedroom|can\'t sleep|midnight|lying awake|before bed|asleep|sleep\\w*)\\b' },
  { id: 'leaky_sink', group: 'home', title: 'a kitchen sink dripping into a bucket, cabinet open underneath', words: '\\b(leak\\w*|drip\\w*|tap|faucet|sink|plumb\\w*|pipe)\\b' },
  { id: 'water_heater', group: 'home', title: 'a basement water heater leaking onto the floor, a flashlight beam', words: '\\b(water heater|hot water|furnace|basement|boiler)\\b' },
  { id: 'roof_leak', group: 'home', title: 'a ceiling stain with a bucket catching drips, rain on the window', words: '\\b(roof\\w*|ceiling|shingle\\w*|gutter\\w*|rain)\\b' },
  { id: 'bathroom_reno', group: 'home', title: 'a gutted bathroom mid-renovation: bare studs, tiles, tools', words: '\\b(bathroom|renovat\\w*|reno|tile\\w*|remodel\\w*)\\b' },
  { id: 'front_door', group: 'home', title: 'someone waiting at a front door on the porch, porch light on', words: '\\b(front door|porch|doorbell|knock\\w*|door ?step|shows up|didn\'t show)\\b' },
  { id: 'home_office', group: 'home', title: 'a homeowner at a desk in a spare room, searching on a laptop', words: '\\b(search\\w*|google\\w*|look\\w* (it )?up|compar\\w* quotes|reviews?|website)\\b' },
  { id: 'moving_day', group: 'home', title: 'a moving truck in a driveway, boxes and a couch on the lawn', words: '\\b(mov(e|ing) (in|out|day)|moving truck|boxes|new place|keys)\\b' },

  // Trades, construction, property.
  { id: 'job_site_framing', group: 'trades', title: 'a house being framed: wood studs, ladders, workers in hard hats', words: '\\b(fram\\w*|job ?site|new build|lumber|studs|crew)\\b' },
  { id: 'drywall_room', group: 'trades', title: 'a room half drywalled: sheets leaning on the wall, a worker on stilts or a ladder', words: '\\b(drywall\\w*|plaster\\w*|mud(ding)?|taping|paint\\w*)\\b' },
  { id: 'estimate_visit', group: 'trades', title: "a tradesperson measuring a wall with a tape in the customer's house, clipboard", words: '\\b(estimate|quote visit|measur\\w*|walk-?through|site visit|clipboard)\\b' },
  { id: 'truck_cab', group: 'trades', title: 'a tradesperson in their pickup cab, phone buzzing on the dash, lunch on the seat', words: '\\b(pickup|in the truck|between jobs|lunch break|on the road|driving|work van|in (his|her|their) (van|truck)|parked (work )?van)\\b' },
  { id: 'ladder_phone', group: 'trades', title: 'a tradesperson up a ladder with full hands while their phone rings in their pocket below', words: '\\b(ladder|hands full|up on|can\'t (answer|pick up)|mid-job|on a job)\\b' },
  { id: 'empty_apartment', group: 'trades', title: 'an empty apartment: bare floors, light through blinds, a FOR RENT sign in the window', words: '\\b(empty (unit|apartment|condo|suite)|vacant|for rent|apartment|condo|sat empty|unit sat)\\b' },
  { id: 'apartment_hallway', group: 'trades', title: "an apartment building hallway with numbered doors, a tenant knocking on the super's door", words: '\\b(hallway|tenants?|super|landlord|apartment building|maintenance request)\\b' },
  { id: 'lobby_mailboxes', group: 'trades', title: 'a building lobby with a wall of mailboxes and a notice board full of flyers', words: '\\b(lobby|mailbox\\w*|notice board|flyers?|notice)\\b' },
  { id: 'handyman_repair', group: 'trades', title: 'a handyman on their back under a sink with a wrench and a toolbox', words: '\\b(repair\\w*|fix\\w* (it|the)|handyman|wrench|toolbox|service call|under (a|the) sink)\\b' },
  { id: 'tool_shop', group: 'trades', title: 'a contractor shop: workbench, tools on a pegboard, a van with its doors open', words: '\\b(shop|workbench|garage|tools|loading the van)\\b' },

  // Restaurants, salons, gyms, auto.
  { id: 'restaurant_kitchen', group: 'food', title: 'a busy restaurant kitchen: cooks at the line, flames, a rail of order tickets', words: '\\b(kitchen|cook\\w*|chef|line|tickets?|orders? (pile|stack)|dinner rush|rush)\\b' },
  { id: 'takeout_counter', group: 'food', title: 'a takeout counter with bags waiting and a phone ringing on the wall', words: '\\b(takeout|take-out|pick ?up order|counter|bags? waiting|order ready)\\b' },
  { id: 'delivery_rider', group: 'food', title: 'a delivery rider on a scooter outside a restaurant at night, insulated bag on the back', words: '\\b(deliver\\w*|courier|driver waiting|app order|uber|doordash|skip)\\b' },
  { id: 'dining_room', group: 'food', title: 'a restaurant dining room: tables, diners, a server with plates', words: '\\b(dining room|tables?|diners?|server|waiter|reservation\\w*|seated)\\b' },
  { id: 'menu_board', group: 'food', title: 'the owner writing the weekly special on a chalkboard by the counter', words: '\\b(special\\w*|menu|chalkboard|post(ed|ing)? (on|to) (instagram|social)|social media)\\b' },
  { id: 'salon_chair', group: 'food', title: 'a stylist cutting a client’s hair in front of a big mirror', words: '\\b(salon|stylist|haircut|hair|chair|colou?r appointment|nails?|barber)\\b' },
  { id: 'salon_desk', group: 'food', title: 'a salon front desk with an appointment book, empty chairs, a phone lighting up', words: '\\b(front desk|booking|appointment book|no-?show|walk-?ins?|reception)\\b' },
  { id: 'gym_floor', group: 'food', title: 'a gym floor: racks of weights, treadmills, people working out', words: '\\b(gym|weights?|treadmill|members?|work(ing)? out|fitness)\\b' },
  { id: 'fitness_class', group: 'food', title: 'a fitness class: instructor at the front, a row of people on mats or bikes', words: '\\b(class|spin|yoga|instructor|trainer|session|studio)\\b' },
  { id: 'detail_bay', group: 'food', title: 'a car in a detailing bay covered in foam, a worker polishing it', words: '\\b(detail\\w*|polish\\w*|car wash|foam|wax\\w*|ceramic)\\b' },
  { id: 'dirty_car', group: 'food', title: 'a muddy car in a driveway, its owner looking at it with a phone in hand', words: '\\b(muddy|dirty car|salt|car (is|looks)|my car)\\b' },

  // Freight, engineering, real estate.
  { id: 'loading_dock', group: 'freight', title: 'a loading dock: trucks backed in, a forklift moving pallets', words: '\\b(loading dock|dock|pallets?|forklift|freight|shipment|load\\w*)\\b' },
  { id: 'dispatch_desk', group: 'freight', title: 'a dispatcher at a desk with several screens and a headset, phones lighting up', words: '\\b(dispatch\\w*|headset|where is (it|my)|tracking|status calls?)\\b' },
  { id: 'semi_cab_night', group: 'freight', title: 'a truck driver in a semi cab on the highway at night, dashboard glow', words: '\\b(truck driver|trucker|semi|highway|long haul|on the road at night|driver)\\b' },
  { id: 'warehouse_aisle', group: 'freight', title: 'a warehouse aisle: tall racks of boxes, a worker scanning a box', words: '\\b(warehouse|racks?|inventory|boxes|scann\\w*|stock)\\b' },
  { id: 'highway_trucks', group: 'freight', title: 'trucks rolling along a highway past signs and fields', words: '\\b(highway|interstate|route|miles|kilomet\\w*|cross-?country)\\b' },
  { id: 'drafting_office', group: 'freight', title: 'an engineering office: engineers at desks with big drawings on screens and paper', words: '\\b(engineer\\w*|drawings?|cad|drafting|design\\w*|stamp\\w*)\\b' },
  { id: 'site_survey', group: 'freight', title: 'a surveyor with a tripod instrument on an empty lot, stakes and flags', words: '\\b(survey\\w*|lot|stakes?|permit\\w*|soil|inspection)\\b' },
  { id: 'plans_meeting', group: 'freight', title: 'a client and an engineer leaning over rolled-out blueprints on a table', words: '\\b(blueprints?|meeting|client (comes|came) in|review(ing)? the plans|consult\\w*)\\b' },
  { id: 'open_house', group: 'freight', title: 'a house with an OPEN HOUSE sign on the lawn, visitors walking in', words: '\\b(open house|showing\\w*|buyers?|viewing)\\b' },
  { id: 'agent_car', group: 'freight', title: 'a real estate agent in their car between showings, phone buzzing in the cupholder', words: '\\b(agent|realtor|between showings|in (her|his|their) car)\\b' },
  { id: 'listing_photos', group: 'freight', title: 'a photographer with a camera on a tripod in an empty, bright living room', words: '\\b(photos?|photographer|listing|camera|pictures?)\\b' },
  { id: 'sold_sign', group: 'freight', title: 'a SOLD sign on a front lawn, a family carrying boxes up the path', words: '\\b(sold|closing|closed on|new owners?|happy buyers?)\\b' },

  // Offices and shops.
  { id: 'office_late', group: 'office', title: 'the owner alone in the office after close, desk lamp on, stacks of paper', words: '\\b(after (close|hours)|late|alone|still at (the|his|her|their) desk|overtime|desk lamp|home office|office at night|(job|paper) folders)\\b' },
  { id: 'paper_pile', group: 'office', title: 'a desk buried in paper: overflowing trays, envelopes, sticky notes', words: '\\b(pile|stack\\w*|paperwork|invoices?|backlog)\\b' },
  { id: 'phone_empty_shop', group: 'office', title: 'an empty shop at night, the phone on the counter ringing with nobody there', words: '\\b(nobody (answers|picks up|there)|rings? out|voicemail|after close|missed call\\w*|unanswered)\\b' },
  { id: 'shop_counter_queue', group: 'office', title: 'a busy front counter: a line of customers, one staff member on the phone', words: '\\b(queue|lineup|line of customers|front counter|back counter|shelf|shelves|stock (is|waiting)|busy counter)\\b' },
  { id: 'storefront_open', group: 'office', title: "the business's storefront in daylight, OPEN sign, someone walking in", words: '\\b(storefront|walk(s|ed)? in|open sign|shop front|front window)\\b' },
  { id: 'storefront_closed', group: 'office', title: 'the storefront at night, CLOSED sign, a customer peering through the glass', words: '\\b(closed|after hours|lights off|locked)\\b' },
  { id: 'calendar_wall', group: 'office', title: 'a wall calendar crowded with scribbles and sticky notes, someone pinning one up', words: '\\b(calendar|schedul\\w*|booked solid|double-?booked|next week|this week)\\b' },
  { id: 'meeting_room', group: 'office', title: 'a small meeting room: a few people around a table, a screen on the wall', words: '\\b(meeting|team|staff meeting|huddle|boardroom)\\b' },
  { id: 'accountant_desk', group: 'office', title: 'an accountant at a desk with a calculator, receipts and two monitors', words: '\\b(accountant|bookkeep\\w*|tax\\w*|receipts?|calculator|numbers|books)\\b' },
  { id: 'parking_lot_call', group: 'office', title: 'a customer sitting in their parked car calling a business, rain on the windshield', words: '\\b(parked|parking lot|in (her|his|their|my) car|car park|calls? from the car)\\b' },

  // Second batch (more beats people recognise).
  { id: 'furnace_cold', group: 'home', title: 'a cold house: a family on the couch under blankets, breath visible, the furnace closet open and dark', words: '\\b(furnace|no heat|cold house|freezing|heat(ing)? (is )?out|blankets?)\\b' },
  { id: 'electrical_panel', group: 'home', title: 'a homeowner with a flashlight at an open breaker panel in a dark hallway, the lights out', words: '\\b(breaker|panel|power (is )?out|lights? (went )?out|electric\\w*|outlet|wiring)\\b' },
  { id: 'family_takeout_dinner', group: 'home', title: 'a family at the dinner table opening takeout bags and containers', words: '\\b(family dinner|takeout bags?|dinner (is )?here|food arrives|order arrive\\w*|eat(ing)? at home)\\b' },
  { id: 'on_hold_kitchen', group: 'home', title: 'someone pacing in their kitchen with the phone to their ear, on hold, the stove clock ticking', words: '\\b(on hold|hold music|put on hold|still waiting|pacing|rings and rings)\\b' },
  { id: 'hvac_outside', group: 'home', title: 'an air conditioner unit beside a house on a hot day, a technician kneeling at it with tools', words: '\\b(air condition\\w*|a/?c|hvac|heat wave|hot day|cooling)\\b' },
  { id: 'house_painting', group: 'home', title: 'a painter on a ladder painting the outside of a house, drop cloths and paint cans below', words: '\\b(paint(er|ing)? the house|exterior|siding|painter)\\b' },
  { id: 'snow_driveway', group: 'home', title: 'a snowed-in driveway at dawn, a homeowner with a shovel, a plow truck passing', words: '\\b(snow\\w*|plow\\w*|ice|winter|shovel\\w*|blizzard)\\b' },
  { id: 'lawn_mowing', group: 'home', title: 'a landscaping crew mowing and trimming a front lawn, their trailer at the curb', words: '\\b(lawn|mow\\w*|landscap\\w* crew|hedge\\w*|trim\\w*|yard work)\\b' },
  { id: 'customer_at_work', group: 'home', title: 'a customer at their own office job, sneaking a call at their cubicle', words: '\\b(at work|on (her|his|their|my) lunch|cubicle|between meetings|from the office)\\b' },

  { id: 'roofers_on_roof', group: 'trades', title: 'roofers on a pitched roof laying shingles, a ladder and a bundle hoist, a dumpster below', words: '\\b(roofers?|shingl\\w*|re-?roof\\w*|on the roof)\\b' },
  { id: 'concrete_pour', group: 'trades', title: 'a concrete truck pouring into forms while workers spread it with rakes', words: '\\b(concrete|pour\\w*|foundation|slab|footings?|cement)\\b' },
  { id: 'site_trailer', group: 'trades', title: 'inside a job site trailer: plans pinned on the wall, a desk, a hard hat, a phone, the site through the window', words: '\\b(site trailer|site office|foreman|superintendent|project manager)\\b' },
  { id: 'van_doors_open', group: 'trades', title: "a tradesperson's van with the back doors open, shelves of parts, the worker grabbing a part", words: '\\b(van|parts|back of the van|service van|truck stock)\\b' },
  { id: 'window_install', group: 'trades', title: 'two installers fitting a new window into a house wall, the old one leaning on the lawn', words: '\\b(windows?|install\\w*|doors? (fitted|installed)|replacement)\\b' },
  { id: 'electrician_wiring', group: 'trades', title: 'an electrician on a step ladder wiring a ceiling light in an unfinished room', words: '\\b(electrician|wiring|wire|light fixture|pot lights?)\\b' },
  { id: 'kitchen_reno', group: 'trades', title: 'a kitchen mid-renovation: cabinets out, a counter being fitted, sawdust and tools', words: '\\b(kitchen reno\\w*|cabinets?|countertops?|new kitchen)\\b' },
  { id: 'fence_build', group: 'trades', title: 'a crew building a wooden fence, post holes dug, a post being set', words: '\\b(fence|fence posts?|gate|property line)\\b' },
  { id: 'crew_morning', group: 'trades', title: 'a crew gathered by their trucks at 7 a.m. with coffees, the boss handing out the day', words: '\\b(crew|7 a\\.?m\\.? start|start of the day|dispatch the crew|morning huddle)\\b' },

  { id: 'pizza_oven', group: 'food', title: 'a pizza shop: a cook sliding a pizza into a glowing oven, boxes stacked to the ceiling', words: '\\b(pizza\\w*|oven|slices?|boxes stacked)\\b' },
  { id: 'coffee_counter', group: 'food', title: 'a coffee shop counter: a barista at the espresso machine, cups lined up, a line of customers', words: '\\b(coffee|caf[eé]|barista|latte|espresso)\\b' },
  { id: 'bakery_display', group: 'food', title: 'a bakery display case full of bread and pastries, the baker behind it with a tray', words: '\\b(bakery|bread|pastr\\w*|cakes?|baker)\\b' },
  { id: 'food_truck', group: 'food', title: 'a food truck at night with a short line at its window and string lights', words: '\\b(food truck|truck window|street food|festival)\\b' },
  { id: 'bar_counter', group: 'food', title: 'a bar: a bartender pouring, stools, bottles glowing on the back shelves', words: '\\b(bar|bartender|pub|drinks?|happy hour|brewery)\\b' },
  { id: 'nail_station', group: 'food', title: 'a nail salon: a technician working on a client at a lit nail station', words: '\\b(nails?|manicure|pedicure|nail tech\\w*)\\b' },
  { id: 'barber_shop', group: 'food', title: 'a barber shop: a barber with clippers, a client in the chair, a waiting bench', words: '\\b(barber\\w*|fade|clippers|beard|shave)\\b' },
  { id: 'spa_room', group: 'food', title: 'a calm spa room: a massage table, candles, folded towels, soft light', words: '\\b(spa|massage|facial|therap\\w*|wellness)\\b' },
  { id: 'personal_trainer', group: 'food', title: 'a personal trainer coaching one client through a squat with a clipboard', words: '\\b(personal train\\w*|coach\\w*|one-on-one|1:1|squat|client session)\\b' },
  { id: 'mechanic_lift', group: 'food', title: 'a car raised on a lift in a garage, a mechanic underneath with a work light', words: '\\b(mechanic|garage|oil change|brakes?|tires?|repair shop|lift)\\b' },

  { id: 'courier_doorstep', group: 'freight', title: 'a courier at a front door handing over a parcel, the delivery van at the curb', words: '\\b(courier|parcel|package|doorstep|delivered|drop-?off)\\b' },
  { id: 'port_containers', group: 'freight', title: 'a port: stacked shipping containers, a gantry crane lifting one onto a truck', words: '\\b(port|containers?|import\\w*|export\\w*|customs|ship)\\b' },
  { id: 'truck_stop_night', group: 'freight', title: 'a truck stop at night: rigs parked under lights, a driver walking back with a coffee', words: '\\b(truck stop|rest stop|overnight|parked rigs?|fuel stop)\\b' },
  { id: 'shipping_counter', group: 'freight', title: 'a shipping counter: a customer dropping off boxes, a clerk weighing one on a scale', words: '\\b(drop off|shipping counter|weigh\\w*|label|scale|send a box)\\b' },
  { id: 'key_handover', group: 'freight', title: 'an agent handing keys to a young couple on the front steps of a house', words: '\\b(keys?|handover|move-?in day|first home|closing day)\\b' },
  { id: 'house_tour', group: 'freight', title: 'an agent showing a couple around a bright kitchen in a house for sale', words: '\\b(tour|walk(ing)? through|show(ing)? (them|the house)|viewing)\\b' },
  { id: 'for_sale_street', group: 'freight', title: 'a street of houses with several FOR SALE signs on the lawns', words: '\\b(for sale|market|listings? (on|in) the (street|area)|neighbou?rhood listings?)\\b' },
  { id: 'car_wash_tunnel', group: 'freight', title: 'a car going through a car wash tunnel, brushes spinning, water spraying', words: '\\b(car wash|wash tunnel|rinse|brushes)\\b' },

  { id: 'reception_phones', group: 'office', title: 'a receptionist with a headset and a desk phone with every line blinking', words: '\\b(receptionist|reception|all (the )?lines|every line|switchboard|front office)\\b' },
  { id: 'whiteboard_plan', group: 'office', title: 'the owner at a whiteboard of jobs and names, crossing one out', words: '\\b(whiteboard|plan the week|job board|schedule board|planning)\\b' },
  { id: 'cash_register_close', group: 'office', title: 'closing time: the owner counting the till at the register, chairs up on the tables', words: '\\b(till|cash register|closing time|end of (the )?day|count(ing|s)? the (till|cash|money))\\b' },
  { id: 'voicemail_light', group: 'office', title: 'a desk phone in a dark office with its red message light blinking, a number on the display', words: '\\b(voicemails?|messages? waiting|blinking light|missed calls? piled)\\b' },
  { id: 'email_flood', group: 'office', title: 'a laptop screen filling with new emails while someone holds their head', words: '\\b(emails?|e-mails?|inbox|unread|notifications?)\\b' },
  { id: 'job_board_wall', group: 'office', title: 'a cork board covered in job cards and pins, a hand pinning a new one', words: '\\b(job cards?|work orders?|tickets? on the board|pinned)\\b' },
  { id: 'break_room', group: 'office', title: 'a staff break room: a coffee maker, a microwave, a worker scrolling their phone', words: '\\b(break room|lunchroom|coffee break|on break)\\b' },
  { id: 'owner_home_late', group: 'office', title: 'the owner at home at night on a laptop at the kitchen counter, the house dark behind them', words: '\\b(at home (late|at night)|after the kids|still working at home|kitchen counter at night)\\b' },
  { id: 'clinic_waiting', group: 'office', title: 'a waiting room: chairs, a reception window, a person checking their watch', words: '\\b(waiting room|clinic|dentist|doctor|check-?in desk)\\b' },
];

export const SET_IDS = STORY_SETS.map((s) => s.id);
const COMPILED = STORY_SETS.filter((s) => s.words).map((s) => ({ id: s.id, group: s.group, re: new RegExp(s.words, 'gi') }));

/** Which groups fit an industry best, so a generic word ("kitchen", "line") picks that trade's scene. */
const INDUSTRY_GROUPS = {
  'Restaurants and takeout': ['food', 'office'],
  'Salons and beauty': ['food', 'office'],
  'Fitness studios': ['food', 'office'],
  'Auto detailing': ['food', 'office'],
  'Shipping and logistics': ['freight', 'office'],
  Engineering: ['freight', 'trades', 'office'],
  'Real estate': ['freight', 'home', 'office'],
  'Construction and contracting': ['trades', 'home', 'office'],
  'Home services': ['trades', 'home', 'office'],
  'Property management': ['trades', 'home', 'office'],
  Accounting: ['office'],
};

/** The list the scriptwriter chooses from, one line each. */
export const SET_GUIDE = STORY_SETS.map((s) => `- ${s.id}: ${s.title}`).join('\n');

/** The business's own room, for a "place" scene nothing else matches. */
const INDUSTRY_PLACE = {
  'Restaurants and takeout': 'restaurant_kitchen', 'Salons and beauty': 'salon_chair', 'Fitness studios': 'fitness_class',
  'Auto detailing': 'detail_bay', 'Shipping and logistics': 'dispatch_desk', Engineering: 'drafting_office',
  'Construction and contracting': 'tool_shop', 'Home services': 'tool_shop', 'Property management': 'paper_pile', Accounting: 'accountant_desk',
};

/** How strongly a set's words match a text: longer, more specific phrases count for more. */
const hits = (re, text) => [...String(text || '').matchAll(re)].reduce((n, m) => n + 1 + m[0].length / 12, 0);

/** How well each set's words fit a scene, best first: the backdrop (where the writer put the scene) outweighs a word the narrator happens to say, and the industry's own scenes win a tie. */
function rank(scene, industry) {
  const said = String(scene?.voiceover || '').replace(/[[\]]/g, '');
  const prefer = INDUSTRY_GROUPS[industry] || ['office'];
  // Another trade's workplace never stands in for this one (a plumber's "kitchen table" is not a
  // restaurant kitchen); the customer's home, offices and the street fit any story.
  const shared = ['home', 'office', 'world'];
  return COMPILED.filter((c) => !industry || shared.includes(c.group) || prefer.includes(c.group)).map((c) => {
    const score = scene?.backdrop ? 4 * hits(c.re, scene.backdrop) + hits(c.re, said) + 0.5 * hits(c.re, scene?.label) : 2 * hits(c.re, said) + hits(c.re, scene?.label);
    return { id: c.id, total: score && score + (prefer.includes(c.group) ? 0.5 : 0) };
  }).filter((r) => r.total > 0).sort((a, b) => b.total - a.total);
}

/**
 * Other drawings of the same kind of beat, so every cut shows something new rather than another
 * framing of one drawing (Dec 3, 2026: the owner noticed cuts "not cutting to something actually
 * different"). A texted reply cuts across a couch, a bed and a desk; a lost total across the empty
 * office, the paper pile and the closed shop. The business's own workplace comes from its industry.
 */
const KIND_COMPANIONS = {
  // A "moment" stays on its own drawing: it is one specific thing (a leaking water heater).
  texts: ['couch_phone', 'bed_phone', 'customer_at_work', 'kitchen_table'],
  chat: ['couch_phone', 'bed_phone', 'customer_at_work', 'kitchen_table'],
  call: ['parking_lot_call', 'on_hold_kitchen', 'reception_phones', 'voicemail_light'],
  call_log: ['voicemail_light', 'reception_phones', 'phone_empty_shop', 'parking_lot_call'],
  calendar: ['calendar_wall', 'whiteboard_plan', 'job_board_wall', 'truck_cab'],
  receipt: ['kitchen_table', 'estimate_visit', 'office_late', 'owner_home_late'],
  printout: ['office_late', 'paper_pile', 'kitchen_table'],
  number: ['office_late', 'paper_pile', 'cash_register_close', 'storefront_closed'],
  tally: ['paper_pile', 'office_late', 'cash_register_close', 'calendar_wall'],
  pile: ['paper_pile', 'email_flood', 'job_board_wall', 'office_late'],
  search: ['home_office', 'couch_phone', 'bed_phone', 'customer_at_work'],
  checkout: ['couch_phone', 'home_office', 'bed_phone'],
  checklist: ['whiteboard_plan', 'office_late', 'calendar_wall'],
  split: ['office_late', 'storefront_closed', 'paper_pile'],
  place: ['office_late', 'whiteboard_plan', 'crew_morning'],
};
/** The business at work, by industry group, for beats about the owner or staff being busy. */
const GROUP_AT_WORK = {
  trades: ['truck_cab', 'handyman_repair', 'crew_morning', 'ladder_phone', 'tool_shop'],
  home: [], office: ['reception_phones', 'office_late'], world: [],
};
const BUSY = /\b(busy|booked|full|solid|under|on a job|job site|out on|across town|van|truck|crew|hands)\b/i;

/** Fill a scene's sets up to four different drawings that fit its beat. */
function withCompanions(list, scene, industry, prev) {
  const allowed = new Set(['home', 'office', 'world', ...(INDUSTRY_GROUPS[industry] || [])]);
  const groupOf = Object.fromEntries(STORY_SETS.map((x) => [x.id, x.group]));
  const said = `${scene?.voiceover || ''} ${scene?.backdrop || ''}`;
  const work = BUSY.test(said) ? (INDUSTRY_GROUPS[industry] || []).flatMap((g) => GROUP_AT_WORK[g] || []) : [];
  const pool = [...work, ...(KIND_COMPANIONS[scene?.kind] || [])];
  const out = [...list];
  for (const id of pool) {
    if (out.length >= 4) break;
    if (!SET_IDS.includes(id) || out.includes(id) || id === prev || !allowed.has(groupOf[id])) continue;
    out.push(id);
  }
  return out;
}

/**
 * The sets a scene cuts between (one to three, the main one first): the writer's set and also when
 * it gave them; else (scripts written before sets existed) the sets whose words match the scene, not
 * opening on the previous scene's picture when another fits nearly as well; else the business's own
 * room for a "place" scene, else the street.
 */
export function pickSets(scene, industry = '', prev = '') {
  const own = [scene?.set, ...(Array.isArray(scene?.also) ? scene.also : [])].filter((id, i, a) => SET_IDS.includes(id) && a.indexOf(id) === i);
  if (own.length) return withCompanions(own.slice(0, 3), scene, industry, prev);
  const kind = scene?.kind || '';
  if (kind === 'street') return ['world_street'];
  if (kind === 'fix' || kind === 'printout') return ['world_business'];
  if (kind === 'share') return ['world_home'];
  const ranked = rank(scene, industry);
  if (ranked.length) {
    const floor = Math.max(2, ranked[0].total * 0.4);
    const list = ranked.filter((r, i) => i === 0 || r.total >= floor);
    if (list[0].id === prev && list[1] && list[1].total >= ranked[0].total * 0.6) list.push(list.shift());
    return withCompanions(list.slice(0, 2).map((r) => r.id), scene, industry, prev);
  }
  if (kind === 'place') return withCompanions([INDUSTRY_PLACE[industry] || 'world_business'], scene, industry, prev);
  const filled = withCompanions([], scene, industry, prev);
  if (filled.length) return filled;
  if (['search', 'call', 'texts', 'checkout'].includes(kind)) return ['world_home'];
  return ['world_street'];
}

/** The one main set for a scene (see pickSets). */
export const pickSet = (scene, industry = '', prev = '') => pickSets(scene, industry, prev)[0];
