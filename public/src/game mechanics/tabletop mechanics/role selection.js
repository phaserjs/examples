class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Role Selection', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Scoreboard banner
        const g = this.add.graphics();
        g.fillStyle(0x0f172a, 0.9);
        g.fillRoundedRect(46, 56, 708, 66, 12);
        g.lineStyle(2, 0xd4af37, 0.85);
        g.strokeRoundedRect(46, 56, 708, 66, 12);

        this.youGold = 4;
        this.youVP = 3;
        this.rivalGold = 4;
        this.rivalVP = 2;
        this.round = 1;
        this.autoDemo = true;

        this.youHud = this.add.text(70, 76, '', { font: 'bold 16px Arial', fill: '#fb923c' });
        this.rivalHud = this.add.text(730, 76, '', { font: 'bold 16px Arial', fill: '#38bdf8' }).setOrigin(1, 0);
        this.roundHud = this.add.text(400, 76, '', { font: 'bold 16px Arial', fill: '#fde68a' }).setOrigin(0.5, 0);

        this.actionBanner = this.add.text(400, 146, 'Pick a role: YOU get the strong Privilege, Rival gets the weaker Follow!', {
            font: 'bold 15px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  4 Puerto Rico / Citadels style role cards
        const defs = [
            { name: 'BUILDER', icon: 'Match3_Icon_19', color: 0xf97316, priv: '+3 VP', follow: '+1 VP', pVP: 3, pG: 0, fVP: 1, fG: 0 },
            { name: 'TRADER', icon: 'Match3_Icon_28', color: 0xfacc15, priv: '+4 Gold', follow: '+2 Gold', pVP: 0, pG: 4, fVP: 0, fG: 2 },
            { name: 'CAPTAIN', icon: 'Match3_Icon_23', color: 0x38bdf8, priv: '+2 VP, +2G', follow: '+1 VP', pVP: 2, pG: 2, fVP: 1, fG: 0 },
            { name: 'MINER', icon: 'Match3_Icon_17', color: 0x22c55e, priv: '+3G, +1 VP', follow: '+1 Gold', pVP: 1, pG: 3, fVP: 0, fG: 1 }
        ];

        this.roles = defs.map((d, i) => this.buildRoleCard(d, 130 + i * 180, 312));

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 420,
            speed: { min: 55, max: 150 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(20);

        const nextBtn = this.add.rectangle(400, 508, 210, 38, 0x2563eb)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 508, 'NEW ROUND (RESET ROLES)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        nextBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetRound();
        });

        this.add.text(400, 570, 'Click any unclaimed Role tile — the picker gets the full Privilege while other players only follow weakly', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Pre-claim MINER by Rival so taken vs available roles read clearly right away
        this.claimRole(this.roles[3], 'rival', true);
        this.refreshHUD();

        //  Auto-demo picks a role smoothly
        this.time.delayedCall(500, () =>
        {
            if (this.autoDemo)
            {
                this.claimRole(this.roles[0], 'you', false);
            }
        });

        this.time.addEvent({
            delay: 2200,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                const open = this.roles.filter((r) => !r.pickedBy);
                if (open.length === 0)
                {
                    this.resetRound();
                }
                else
                {
                    const who = open.length % 2 === 0 ? 'rival' : 'you';
                    this.claimRole(open[0], who, false);
                }
            }
        });
    }

    buildRoleCard (def, x, y)
    {
        const box = this.add.rectangle(x, y, 160, 268, 0x1e293b, 0.96)
            .setStrokeStyle(3, def.color)
            .setInteractive({ useHandCursor: true });

        this.add.rectangle(x, y - 110, 156, 40, def.color, 0.9);
        this.add.text(x, y - 110, def.name, { font: 'bold 16px Arial', fill: '#0f172a' }).setOrigin(0.5);
        const icon = this.add.image(x, y - 48, 'match3', def.icon).setDisplaySize(54, 54);

        this.add.text(x, y + 2, 'PICKER PRIVILEGE', { font: 'bold 11px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.add.text(x, y + 22, def.priv, { font: 'bold 16px Arial', fill: '#4ade80' }).setOrigin(0.5);

        this.add.text(x, y + 54, 'OTHERS FOLLOW', { font: 'bold 11px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.add.text(x, y + 72, def.follow, { font: 'bold 14px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

        const badge = this.add.rectangle(x, y + 108, 128, 28, 0x0f172a).setStrokeStyle(2, 0x475569);
        const badgeTxt = this.add.text(x, y + 108, 'AVAILABLE', { font: 'bold 12px Arial', fill: '#e2e8f0' }).setOrigin(0.5);

        const role = { ...def, x, y, box, icon, badge, badgeTxt, pickedBy: null };

        box.on('pointerover', () =>
        {
            if (!role.pickedBy) box.setScale(1.04);
        });
        box.on('pointerout', () => box.setScale(1));
        box.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.onRoleClick(role);
        });

        return role;
    }

    onRoleClick (role)
    {
        if (role.pickedBy)
        {
            this.actionBanner.setText(`${role.name} already taken this round!`).setFill('#f87171');
            return;
        }
        this.claimRole(role, 'you', false);

        //  Rival takes one remaining role shortly after
        this.time.delayedCall(650, () =>
        {
            const open = this.roles.filter((r) => !r.pickedBy);
            if (open.length > 0)
            {
                this.claimRole(Phaser.Utils.Array.GetRandom(open), 'rival', false);
            }
        });
    }

    claimRole (role, who, silent)
    {
        role.pickedBy = who;
        if (who === 'you')
        {
            this.youVP += role.pVP;
            this.youGold += role.pG;
            this.rivalVP += role.fVP;
            this.rivalGold += role.fG;
        }
        else
        {
            this.rivalVP += role.pVP;
            this.rivalGold += role.pG;
            this.youVP += role.fVP;
            this.youGold += role.fG;
        }

        const isYou = who === 'you';
        role.box.setAlpha(0.65).setStrokeStyle(3, isYou ? 0xf97316 : 0x38bdf8);
        role.badge.setFillStyle(isYou ? 0xea580c : 0x0284c7);
        role.badgeTxt.setText(isYou ? 'PICKED: YOU' : 'PICKED: RIVAL').setFill('#ffffff');

        if (!silent)
        {
            this.sparks.explode(14, role.x, role.y);
            this.actionBanner.setText(
                `${isYou ? 'YOU' : 'RIVAL'} chose ${role.name}: ${role.priv}  |  ${isYou ? 'Rival' : 'You'} follow: ${role.follow}`
            ).setFill(isYou ? '#fb923c' : '#38bdf8');
        }
        this.refreshHUD();
    }

    resetRound ()
    {
        this.round++;
        this.roles.forEach((r) =>
        {
            r.pickedBy = null;
            r.box.setAlpha(1).setStrokeStyle(3, r.color);
            r.badge.setFillStyle(0x0f172a);
            r.badgeTxt.setText('AVAILABLE').setFill('#e2e8f0');
        });
        this.actionBanner.setText(`Round ${this.round}: All 4 roles refreshed — pick your privilege!`).setFill('#fde68a');
        this.refreshHUD();
    }

    refreshHUD ()
    {
        this.youHud.setText(`YOU: ${this.youVP} VP  |  ${this.youGold}G`);
        this.rivalHud.setText(`RIVAL: ${this.rivalVP} VP  |  ${this.rivalGold}G`);
        this.roundHud.setText(`ROUND ${this.round}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
