# Synchronized by tools/prints.mjs
extends RefCounted

const SUMMITS = [
	{
		"gate": [
			[
				0.02,
				0.44
			],
			[
				1.68,
				0.58
			]
		],
		"main": [
			[
				2.12,
				1.44
			],
			[
				1.28,
				2.26
			],
			[
				0.12,
				2.13
			],
			[
				-1.85,
				1.18
			],
			[
				-3.17,
				1.4
			],
			[
				-4.37,
				2.74
			]
		],
		"side": [
			[
				3.63,
				-0.24
			],
			[
				5.18,
				-0.05
			]
		],
		"pads": [
			[
				-4.2,
				-0.1
			],
			[
				-1.8,
				3.07
			],
			[
				1.83,
				-1.39
			],
			[
				4.24,
				1.51
			]
		]
	},
	{
		"gate": [
			[
				0.13,
				0.52
			],
			[
				-0.33,
				1.35
			]
		],
		"main": [
			[
				-1.5,
				2.7
			],
			[
				-3.25,
				2.48
			],
			[
				-3.56,
				1.12
			],
			[
				-4.98,
				0.51
			]
		],
		"side": [
			[
				1.42,
				1.65
			],
			[
				2.12,
				0.15
			],
			[
				3.35,
				-0.38
			],
			[
				4.25,
				0.51
			],
			[
				4.84,
				1.77
			]
		],
		"pads": [
			[
				-4.61,
				2.38
			],
			[
				-1.94,
				0.78
			],
			[
				1.51,
				-1.55
			],
			[
				3.06,
				2.05
			]
		]
	},
	{
		"gate": [
			[
				0.26,
				0.49
			],
			[
				1.4,
				0.76
			]
		],
		"main": [
			[
				1.51,
				1.98
			],
			[
				0.35,
				2.87
			],
			[
				-1.08,
				2.65
			],
			[
				-2.15,
				0.95
			],
			[
				-3.5,
				0.53
			],
			[
				-4.68,
				1.6
			]
		],
		"side": [
			[
				2.68,
				1.41
			],
			[
				4.08,
				1.08
			],
			[
				4.89,
				-0.67
			]
		],
		"pads": [
			[
				-3.45,
				2.37
			],
			[
				-0.41,
				1.18
			],
			[
				1.81,
				-1.46
			],
			[
				3.94,
				-1.32
			]
		]
	}
]
const NAMES = [
	[
		"Pinewatch",
		"Gullhaven",
		"Kelp Sound"
	],
	[
		"Ember Cay",
		"Redleaf Point",
		"Amber Bay"
	],
	[
		"Frostholm",
		"Winter Reach",
		"Glacier Isle"
	]
]
const LEVELS = [
	1.12,
	-0.45,
	-1.35,
	-2.25,
	-3.15
]
const SEAS = [
	0,
	-0.92,
	-1.82,
	-2.72,
	-3.62
]
const TIDENAMES = [
	"High Tide",
	"Falling Tide",
	"Half Tide",
	"Ebb Tide",
	"Low Tide"
]
const WEAPONS = [
	{
		"name": "Cannon",
		"price": 70,
		"range": 3.52,
		"damage": 23,
		"delay": 1.48,
		"info": "Shells burst in a small area.",
		"special": "Triple barrage"
	},
	{
		"name": "Harpoon",
		"price": 55,
		"range": 3.28,
		"damage": 12,
		"delay": 0.58,
		"info": "Fast single-target bolts.",
		"special": "Pull an enemy back"
	},
	{
		"name": "Storm Rod",
		"price": 85,
		"range": 3.1,
		"damage": 13,
		"delay": 1.04,
		"info": "Lightning jumps to 3 enemies.",
		"special": "Chain to 6 enemies"
	}
]
const PATHS = [
	[
		{
			"name": "Bombard",
			"info": "High arcs. 50% wider explosions.",
			"special": "Three wide blasts"
		},
		{
			"name": "Hullbreaker",
			"info": "75% more direct damage. Half the blast radius.",
			"special": "Three heavy hits"
		}
	],
	[
		{
			"name": "Twin Hooks",
			"info": "Fire a second bolt at another target for 70% damage.",
			"special": "Pull both targets"
		},
		{
			"name": "Keelhaul",
			"info": "Slow the target by 45% for one second.",
			"special": "Double the pull distance"
		}
	],
	[
		{
			"name": "Arc Relay",
			"info": "Hit four foes. Lightning jumps 50% farther.",
			"special": "Chain to 8 enemies"
		},
		{
			"name": "Maelstrom",
			"info": "Replace the chain with a shockwave around the target.",
			"special": "Double the shock radius"
		}
	]
]
const FOES = [
	{
		"name": "Drowned",
		"hp": 54,
		"speed": 0.79,
		"leak": 2
	},
	{
		"name": "Runner",
		"hp": 36,
		"speed": 1.36,
		"leak": 2
	},
	{
		"name": "Armored",
		"hp": 160,
		"speed": 0.64,
		"leak": 4
	},
	{
		"name": "Admiral",
		"hp": 1160,
		"speed": 0.57,
		"leak": 20
	}
]
const KEEPERS = {
	"Lamplighter": "Focus costs 40 energy instead of 50.",
	"Shipwright": "Towers built below the summit deal 15% more damage.",
	"Warden": "Repair 2 health after each of the first four waves."
}
const CONDITIONS = {
	"Clear skies": "The second landing opens on wave 3.",
	"Sea mist": "Low platforms lose 10% range. Elevated towers see through the mist.",
	"Thunderstorm": "Enemies move 10% faster. Focus recharges 50% faster.",
	"Spring tide": "Both shores send attackers from wave 2."
}
const PRIORITIES = [
	"First",
	"Last",
	"Strongest",
	"Weakest",
	"Closest"
]
const EVENTS = {
	"wreck": {
		"name": "The Shipwreck",
		"story": "A brass lantern still burns among the broken spars. The tide will take whatever you leave behind.",
		"options": [
			[
				"Salvage the cargo",
				"Gain 80 gold."
			],
			[
				"Save the lantern",
				"Double the recharge rate of Focus."
			]
		]
	},
	"wall": {
		"name": "The Sea Wall",
		"story": "The old breakwater lies in pieces. There is enough stone for one repair.",
		"options": [
			[
				"Restore the wall",
				"Divert every other arrival from the second landing to the first."
			],
			[
				"Repair the beacon",
				"Restore up to 10 lighthouse health."
			]
		]
	},
	"treasure": {
		"name": "The Smuggler’s Chest",
		"story": "Beneath a false bottom you find a ledger of debts. The harbor guild still honors its seal.",
		"options": [
			[
				"Pocket the coins",
				"Gain 65 gold now."
			],
			[
				"Collect the bounty",
				"Earn 2 extra gold for every enemy defeated from now on."
			]
		]
	},
	"ruins": {
		"name": "The Sunken Foundry",
		"story": "The old gunsmith’s forge is cold. Its last tools could refit the towers or strengthen the new outposts.",
		"options": [
			[
				"Recover the tools",
				"Reduce the cost of every future upgrade by 20 gold."
			],
			[
				"Raise the batteries",
				"Towers below the summit gain 25% range."
			]
		]
	},
	"shrine": {
		"name": "The Tidemother’s Shrine",
		"story": "A voice in the stone offers to kindle the beam with a piece of the lighthouse flame.",
		"options": [
			[
				"Offer the flame",
				"Sacrifice 5 health. Charged shots deal 75% more damage."
			],
			[
				"Take the blessing",
				"Restore up to 4 health and refill Focus."
			]
		]
	}
}
const RELICS = {
	"Broken Lens": "A second beam shines in the opposite direction.",
	"Clockwork Heart": "The lighthouse turns 45% faster.",
	"Powder Keg": "Cannon explosions cover twice the radius.",
	"Barbed Steel": "Harpoons deal 65% more damage.",
	"Storm Bottle": "Lightning strikes two extra targets. Maelstrom gains 0.6 radius.",
	"Spyglass": "All towers gain 20% more range.",
	"Sunstone": "Illuminated shots deal 50% more damage.",
	"Ship’s Bell": "All towers fire 20% faster.",
	"Treasure Map": "Recover 95 gold immediately.",
	"Cold Iron": "Every hit slows its target by 25% for a second."
}
const WAVES = [
	[
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0
	],
	[
		0,
		0,
		1,
		1,
		0,
		0,
		1,
		1,
		0,
		0,
		1,
		1,
		0,
		0
	],
	[
		0,
		1,
		0,
		0,
		2,
		0,
		1,
		1,
		1,
		0,
		2,
		0,
		1,
		0,
		1,
		0,
		1,
		0
	],
	[
		2,
		0,
		0,
		1,
		2,
		0,
		1,
		1,
		2,
		0,
		1,
		2,
		0,
		0,
		2,
		1,
		0,
		1,
		1,
		2,
		2,
		0,
		1,
		1
	],
	[
		2,
		0,
		0,
		2,
		0,
		1,
		3,
		2,
		0,
		1,
		1,
		1,
		0,
		0,
		2,
		1,
		2,
		0,
		1,
		1,
		2,
		2,
		1,
		0,
		1,
		1,
		2,
		1,
		1,
		0
	]
]
const WEIGHTS = {
	"Common": 6,
	"Rare": 4,
	"Epic": 2,
	"Legendary": 1
}
const RARITY = {
	"Broken Lens": "Legendary",
	"Clockwork Heart": "Rare",
	"Powder Keg": "Common",
	"Barbed Steel": "Rare",
	"Storm Bottle": "Common",
	"Spyglass": "Rare",
	"Sunstone": "Epic",
	"Ship’s Bell": "Epic",
	"Treasure Map": "Common",
	"Cold Iron": "Legendary"
}
