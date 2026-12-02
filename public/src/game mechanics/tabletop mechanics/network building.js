class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Network Building', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Vintage railway map panel
        const panel = this.add.graphics();
        panel.fillStyle(0x132033, 0.94);
        panel.fillRoundedRect(42, 60, 716, 424, 16);
        panel.lineStyle(3, 0xd4af37, 0.85);
        panel.strokeRoundedRect(42, 60, 716, 424, 16);

        //  Subtle map coordinate grid lines
        panel.lineStyle(1, 0x334155, 0.35);
        for (let gx = 120; gx < 740; gx += 80) panel.lineBetween(gx, 66, gx, 478);
        for (let gy = 130; gy < 470; gy += 70) panel.lineBetween(48, gy, 752, gy);

        //  Ticket Goal & Status bar
        this.goalText = this.add.text(64, 74, 'TICKET: Connect PORT ↔ CROWN (+15 VP)', {
            font: 'bold 15px Arial',
            fill: '#fde68a'
        });
        this.statsText = this.add.text(736, 74, '', {
            font: 'bold 15px Arial',
            fill: '#38bdf8'
        }).setOrigin(1, 0);

        //  8 map cities
        this.cities = [
            { name: 'PORT', x: 112, y: 178, goal: true },
            { name: 'CREST', x: 288, y: 146 },
            { name: 'PEAK', x: 500, y: 162 },
            { name: 'CROWN', x: 688, y: 192, goal: true },
            { name: 'VALE', x: 186, y: 360 },
            { name: 'FORGE', x: 390, y: 314 },
            { name: 'MILL', x: 562, y: 368 },
            { name: 'BAY', x: 686, y: 396 }
        ];

        //  11 candidate routes between cities
        this.edges = [
            { a: 0, b: 1, cost: 2, built: true },
            { a: 1, b: 2, cost: 3, built: false },
            { a: 2, b: 3, cost: 3, built: false },
            { a: 0, b: 4, cost: 2, built: true },
            { a: 4, b: 5, cost: 3, built: true },
            { a: 1, b: 5, cost: 2, built: false },
            { a: 5, b: 2, cost: 2, built: false },
            { a: 5, b: 6, cost: 2, built: false },
            { a: 6, b: 3, cost: 3, built: false },
            { a: 6, b: 7, cost: 2, built: false },
            { a: 3, b: 7, cost: 3, built: false }
        ];

        this.routeGfx = this.add.graphics().setDepth(2);
        this.autoDemo = true;
        this.tracksLeft = 18;
        this.vp = 7;

        //  Clickable cost badges at the midpoint of every route
        this.edges.forEach((edge) =>
        {
            const ca = this.cities[edge.a];
            const cb = this.cities[edge.b];
            const mx = (ca.x + cb.x) / 2;
            const my = (ca.y + cb.y) / 2;

            edge.mx = mx;
            edge.my = my;
            edge.badge = this.add.circle(mx, my, 15, 0x1e293b)
                .setStrokeStyle(2, 0x94a3b8)
                .setDepth(6)
                .setInteractive({ useHandCursor: true });
            edge.costTxt = this.add.text(mx, my, String(edge.cost), {
                font: 'bold 13px Arial',
                fill: '#f8fafc'
            }).setOrigin(0.5).setDepth(7);

            edge.badge.on('pointerover', () =>
            {
                if (!edge.built) edge.badge.setScale(1.2).setStrokeStyle(3, 0xfacc15);
            });
            edge.badge.on('pointerout', () => edge.badge.setScale(1).setStrokeStyle(2, edge.built ? 0xf97316 : 0x94a3b8));
            edge.badge.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.claimEdge(edge);
            });
        });

        //  Draw city stations on top of lines
        this.cities.forEach((c) =>
        {
            this.add.circle(c.x, c.y, c.goal ? 14 : 11, c.goal ? 0xfacc15 : 0x0f172a)
                .setStrokeStyle(3, c.goal ? 0xffffff : 0x38bdf8)
                .setDepth(8);
            this.add.text(c.x, c.y + 24, c.name, {
                font: 'bold 12px Arial',
                fill: c.goal ? '#fde047' : '#e2e8f0',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5).setDepth(9);
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 420,
            speed: { min: 50, max: 140 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        const resetBtn = this.add.rectangle(400, 518, 176, 36, 0x2563eb)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 518, 'RESET NETWORK', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetMap();
        });

        this.add.text(400, 570, 'Click any route number badge to lay track between cities and complete the PORT ↔ CROWN network ticket', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.redrawNetwork();

        //  Auto-demo builds routes toward CROWN
        const autoOrder = [ 6, 2, 7, 8 ];
        let autoStep = 0;

        this.time.delayedCall(550, () =>
        {
            if (this.autoDemo)
            {
                this.claimEdge(this.edges[autoOrder[autoStep++]]);
            }
        });

        this.time.addEvent({
            delay: 1800,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (autoStep >= autoOrder.length)
                {
                    autoStep = 0;
                    this.resetMap();
                }
                else
                {
                    this.claimEdge(this.edges[autoOrder[autoStep++]]);
                }
            }
        });
    }

    claimEdge (edge)
    {
        if (edge.built || this.tracksLeft < edge.cost)
        {
            return;
        }
        edge.built = true;
        this.tracksLeft -= edge.cost;
        this.vp += edge.cost * 2;
        this.sparks.explode(14, edge.mx, edge.my);
        this.redrawNetwork();
    }

    isConnected (startIdx, endIdx)
    {
        const visited = new Set([ startIdx ]);
        const queue = [ startIdx ];
        while (queue.length > 0)
        {
            const cur = queue.shift();
            if (cur === endIdx) return true;
            for (const e of this.edges)
            {
                if (!e.built) continue;
                const next = e.a === cur ? e.b : (e.b === cur ? e.a : -1);
                if (next >= 0 && !visited.has(next))
                {
                    visited.add(next);
                    queue.push(next);
                }
            }
        }
        return false;
    }

    resetMap ()
    {
        this.tracksLeft = 18;
        this.vp = 7;
        this.edges.forEach((e, i) => { e.built = (i === 0 || i === 3 || i === 4); });
        this.redrawNetwork();
    }

    redrawNetwork ()
    {
        this.routeGfx.clear();

        this.edges.forEach((edge) =>
        {
            const ca = this.cities[edge.a];
            const cb = this.cities[edge.b];

            if (edge.built)
            {
                this.routeGfx.lineStyle(9, 0x7c2d12, 0.9);
                this.routeGfx.lineBetween(ca.x, ca.y, cb.x, cb.y);
                this.routeGfx.lineStyle(4, 0xf97316, 1);
                this.routeGfx.lineBetween(ca.x, ca.y, cb.x, cb.y);
                edge.badge.setFillStyle(0xea580c).setStrokeStyle(2, 0xfde047);
                edge.costTxt.setText('✓');
            }
            else
            {
                //  Dashed unclaimed track segments
                const dist = Phaser.Math.Distance.Between(ca.x, ca.y, cb.x, cb.y);
                const steps = Math.floor(dist / 16);
                this.routeGfx.lineStyle(3, 0x64748b, 0.75);
                for (let s = 0; s < steps; s += 2)
                {
                    const t0 = s / steps;
                    const t1 = Math.min(1, (s + 1) / steps);
                    this.routeGfx.lineBetween(
                        Phaser.Math.Linear(ca.x, cb.x, t0),
                        Phaser.Math.Linear(ca.y, cb.y, t0),
                        Phaser.Math.Linear(ca.x, cb.x, t1),
                        Phaser.Math.Linear(ca.y, cb.y, t1)
                    );
                }
                edge.badge.setFillStyle(0x1e293b).setStrokeStyle(2, 0x94a3b8);
                edge.costTxt.setText(String(edge.cost));
            }
        });

        const linked = this.isConnected(0, 3);
        const totalVP = this.vp + (linked ? 15 : 0);
        this.goalText.setText(linked ? '★ TICKET COMPLETE! PORT ↔ CROWN LINKED (+15 VP) ★' : 'TICKET: Connect PORT ↔ CROWN (+15 VP)')
            .setFill(linked ? '#4ade80' : '#fde68a');
        this.statsText.setText(`TRACKS: ${this.tracksLeft}  |  SCORE: ${totalVP} VP`);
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
