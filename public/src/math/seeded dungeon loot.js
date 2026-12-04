class Example extends Phaser.Scene
{
    seeds = [ 'PHASER-4', 'DRAGON-77', 'CYBER-99', 'ARCADE-85' ];
    seedIndex = 0;
    cardGfx;
    cardTexts = [];
    seedBanner;

    create ()
    {
        this.add.text(400, 20, 'Phaser.Math.RandomDataGenerator — Seeded Loot Table', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 46, 'Same seed always reproduces the exact same weightedPick(), shuffle(), and stat rolls', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        this.seedBanner = this.add.text(400, 82, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.cardGfx = this.add.graphics();

        for (let i = 0; i < 6; i++)
        {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const cx = 152 + col * 248;
            const cy = 204 + row * 196;

            const rarity = this.add.text(cx, cy - 62, '', {
                fontFamily: 'monospace',
                fontSize: '11px',
                fontStyle: 'bold'
            }).setOrigin(0.5);

            const name = this.add.text(cx, cy - 22, '', {
                fontFamily: 'monospace',
                fontSize: '15px',
                fontStyle: 'bold',
                color: '#ffffff',
                align: 'center'
            }).setOrigin(0.5);

            const stats = this.add.text(cx, cy + 34, '', {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#cbd5e1',
                align: 'center',
                lineSpacing: 6
            }).setOrigin(0.5);

            this.cardTexts.push({ cx, cy, rarity, name, stats });
        }

        this.rollForSeed();

        this.add.text(400, 558, 'Click / SPACE: switch seed (deterministic!)  |  1-4: pick seed directly', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        const nextSeed = () =>
        {
            this.seedIndex = (this.seedIndex + 1) % this.seeds.length;
            this.rollForSeed();
        };

        this.input.on('pointerdown', nextSeed);
        this.input.keyboard.on('keydown-SPACE', nextSeed);
        this.input.keyboard.on('keydown-ONE', () => { this.seedIndex = 0; this.rollForSeed(); });
        this.input.keyboard.on('keydown-TWO', () => { this.seedIndex = 1; this.rollForSeed(); });
        this.input.keyboard.on('keydown-THREE', () => { this.seedIndex = 2; this.rollForSeed(); });
        this.input.keyboard.on('keydown-FOUR', () => { this.seedIndex = 3; this.rollForSeed(); });
    }

    rollForSeed ()
    {
        const seed = this.seeds[this.seedIndex];
        const rnd = new Phaser.Math.RandomDataGenerator([ seed ]);

        //  weightedPick favors items earlier in the array!
        const rarities = [
            { tier: 'COMMON', color: 0x94a3b8, hex: '#cbd5e1', mult: 1.0 },
            { tier: 'UNCOMMON', color: 0x4ade80, hex: '#4ade80', mult: 1.3 },
            { tier: 'RARE', color: 0x38bdf8, hex: '#38bdf8', mult: 1.7 },
            { tier: 'EPIC', color: 0xc084fc, hex: '#c084fc', mult: 2.2 },
            { tier: 'LEGENDARY', color: 0xfbbf24, hex: '#fbbf24', mult: 3.0 }
        ];

        const prefixes = rnd.shuffle([ 'Blazing', 'Frost', 'Shadow', 'Astral', 'Venom', 'Runic', 'Storm', 'Solar' ]);
        const items = rnd.shuffle([ 'Blade', 'Aegis', 'Wand', 'Bow', 'Helm', 'Ring', 'Relic', 'Cloak' ]);

        this.seedBanner.setText(`Active Seed [${this.seedIndex + 1}/${this.seeds.length}]: "${seed}"   |   Deterministic Output`);

        const g = this.cardGfx;
        g.clear();

        for (let i = 0; i < 6; i++)
        {
            const slot = this.cardTexts[i];
            const tier = rnd.weightedPick(rarities);
            const atk = Math.round(rnd.between(12, 34) * tier.mult);
            const crit = rnd.between(4, 28);
            const value = Math.round(rnd.between(40, 120) * tier.mult);

            g.fillStyle(0x161f30, 1);
            g.fillRoundedRect(slot.cx - 110, slot.cy - 84, 220, 168, 10);
            g.lineStyle(2, tier.color, 0.9);
            g.strokeRoundedRect(slot.cx - 110, slot.cy - 84, 220, 168, 10);

            slot.rarity.setText(tier.tier).setColor(tier.hex);
            slot.name.setText(`${prefixes[i]}\n${items[i]}`);
            slot.stats.setText([
                `Power : +${atk}`,
                `Crit  : ${crit}%`,
                `Gold  : ${value}g`
            ]);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
