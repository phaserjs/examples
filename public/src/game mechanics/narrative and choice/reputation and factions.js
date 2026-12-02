class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 344, 800, 14, 0x334155);
        this.add.rectangle(400, 476, 800, 252, 0x0b101d, 0.92);

        this.add.text(400, 26, 'Reputation & Factions', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        //  Left Faction Card: Iron Guild
        this.guildPanel = this.add.rectangle(166, 224, 262, 276, 0x0f172a, 0.9).setStrokeStyle(3, 0x38bdf8);
        this.add.text(166, 108, 'IRON GUILD', { fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold', color: '#38bdf8' }).setOrigin(0.5);
        this.guildNpc = this.add.image(166, 186, 'monsters', 'guard').setScale(0.95);
        this.add.rectangle(166, 258, 212, 16, 0x1e293b).setStrokeStyle(1.5, 0x64748b);
        this.guildFill = this.add.rectangle(62, 258, 120, 12, 0x4ade80).setOrigin(0, 0.5);
        this.guildRank = this.add.text(166, 286, 'ALLIED ♥ (85)', { fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color: '#4ade80' }).setOrigin(0.5);
        this.guildPerk = this.add.text(166, 324, '✓ UNLOCKED: Guild Armory', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#bbf7d0',
            backgroundColor: '#14532d', padding: { x: 8, y: 4 }
        }).setOrigin(0.5);

        //  Right Faction Card: Shadow Gang
        this.gangPanel = this.add.rectangle(634, 224, 262, 276, 0x0f172a, 0.9).setStrokeStyle(3, 0xf87171);
        this.add.text(634, 108, 'SHADOW GANG', { fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold', color: '#f87171' }).setOrigin(0.5);
        this.gangNpc = this.add.image(634, 186, 'monsters', 'ruffian').setScale(0.95).setFlipX(true);
        this.add.rectangle(634, 258, 212, 16, 0x1e293b).setStrokeStyle(1.5, 0x64748b);
        this.gangFill = this.add.rectangle(530, 258, 80, 12, 0xf87171).setOrigin(0, 0.5);
        this.gangRank = this.add.text(634, 286, 'HOSTILE ✕ (20)', { fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color: '#f87171' }).setOrigin(0.5);
        this.gangPerk = this.add.text(634, 324, '✕ LOCKED: Black Market', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#fecaca',
            backgroundColor: '#7f1d1d', padding: { x: 8, y: 4 }
        }).setOrigin(0.5);

        //  Center Player Envoy
        this.hero = this.add.image(400, 264, 'monsters', 'swashbuckler').setScale(0.84);
        this.add.text(400, 328, 'PLAYER', { fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#fde047' }).setOrigin(0.5);

        this.tribute = this.add.image(400, 240, 'diamond').setScale(1.15).setVisible(false).setDepth(10);
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'red' ], lifespan: 440, speed: { min: 45, max: 135 },
            scale: { start: 0.38, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(12);

        this.statusText = this.add.text(400, 408, 'Aiding one rival faction boosts their standing while angering the other!', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#e2e8f0'
        }).setOrigin(0.5);

        //  Action buttons
        const actions = [
            { x: 166, label: 'AID GUILD\n(+25 Guild / -20 Gang)', fill: 0x1d4ed8, stroke: 0x38bdf8, dg: 25, dn: -20, target: 'guild' },
            { x: 400, label: 'BROKER TRUCE\n(+10 Guild / +10 Gang)', fill: 0x854d0e, stroke: 0xfacc15, dg: 10, dn: 10, target: 'both' },
            { x: 634, label: 'AID GANG\n(-20 Guild / +25 Gang)', fill: 0x991b1b, stroke: 0xf87171, dg: -20, dn: 25, target: 'gang' }
        ];
        actions.forEach((a) =>
        {
            const btn = this.add.rectangle(a.x, 480, 214, 58, a.fill)
                .setStrokeStyle(2, a.stroke).setInteractive({ useHandCursor: true });
            this.add.text(a.x, 480, a.label, {
                fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#ffffff', align: 'center'
            }).setOrigin(0.5);
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.applyAction(a.dg, a.dn, a.target);
            });
        });

        this.add.text(400, 568, 'Click a faction action to shift standings — reach 65+ to unlock faction perks, below 35 turns hostile', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.guildRep = 58;
        this.gangRep = 42;
        this.autoDemo = true;
        this.demoToggle = true;
        this.refreshBars();

        //  Auto-demo delivers tribute to Guild right away so thumbnail deterministically shows ALLIED ♥ vs HOSTILE ✕
        this.applyAction(25, -20, 'guild');
        this.time.addEvent({
            delay: 2500,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.demoToggle = !this.demoToggle;
                if (this.demoToggle)
                {
                    this.applyAction(35, -30, 'guild');
                }
                else
                {
                    this.applyAction(-30, 35, 'gang');
                }
            }
        });
    }

    applyAction (dg, dn, target)
    {
        this.guildRep = Phaser.Math.Clamp(this.guildRep + dg, 0, 100);
        this.gangRep = Phaser.Math.Clamp(this.gangRep + dn, 0, 100);

        //  Animate tribute gift arcing toward aided faction
        const destX = target === 'guild' ? 166 : (target === 'gang' ? 634 : 400);
        this.tribute.setPosition(400, 244).setVisible(true);
        this.tweens.add({
            targets: this.tribute,
            x: destX,
            y: 190,
            duration: 360,
            ease: 'Cubic.easeOut',
            onComplete: () =>
            {
                this.tribute.setVisible(false);
                this.sparks.explode(14, destX, 190);
            }
        });

        this.floatDelta(166, 148, dg);
        this.floatDelta(634, 148, dn);
        this.statusText.setText(target === 'guild'
            ? 'Guild accepts your aid! Shadow Gang marks you as an enemy.'
            : (target === 'gang' ? 'Shadow Gang welcomes you! Iron Guild seals its gates.' : 'Both factions accept a fragile truce.'));
        this.refreshBars();
    }

    floatDelta (x, y, val)
    {
        const txt = this.add.text(x, y, val >= 0 ? `+${val}` : `${val}`, {
            fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold',
            color: val >= 0 ? '#4ade80' : '#f87171', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(14);
        this.tweens.add({ targets: txt, y: y - 42, alpha: 0, duration: 950, onComplete: () => txt.destroy() });
    }

    refreshBars ()
    {
        const styleFaction = (rep, fill, rankTxt, perkTxt, unlockLabel, lockLabel) =>
        {
            const allied = rep >= 65;
            const hostile = rep < 35;
            fill.width = Math.max(4, (rep / 100) * 208);
            fill.setFillStyle(allied ? 0x4ade80 : (hostile ? 0xef4444 : 0xfacc15));
            rankTxt.setText(allied ? `ALLIED ♥ (${rep})` : (hostile ? `HOSTILE ✕ (${rep})` : `NEUTRAL (${rep})`));
            rankTxt.setColor(allied ? '#4ade80' : (hostile ? '#f87171' : '#fde047'));
            perkTxt.setText(allied ? `✓ UNLOCKED: ${unlockLabel}` : `✕ LOCKED: ${lockLabel}`);
            perkTxt.setStyle({
                color: allied ? '#bbf7d0' : '#fecaca',
                backgroundColor: allied ? '#14532d' : '#7f1d1d'
            });
        };

        styleFaction(this.guildRep, this.guildFill, this.guildRank, this.guildPerk, 'Guild Armory', 'Guild Armory');
        styleFaction(this.gangRep, this.gangFill, this.gangRank, this.gangPerk, 'Black Market', 'Black Market');
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b101d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
