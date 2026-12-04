//  Mesh2D buildOrderedIndices(strategy) — visualizes how strategies 0, 1, and 2 pack
//  shuffled triangles into sprite-batchable quads (green) vs. wasted degenerate pads (red/orange).

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grid', 'assets/pics/uv-grid.jpg');
    }

    create ()
    {
        this.add.text(400, 24, 'Mesh2D: buildOrderedIndices(0 / 1 / 2) Comparison', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5);

        this.add.text(400, 48, 'All 3 panels render the SAME shuffled 32-triangle mesh — green = paired quad, orange = degenerate pad', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#94a3b8'
        }).setOrigin(0.5);

        //  Three side-by-side strategy panels
        this.panelSpecs = [
            { strategy: 0, cx: 142, title: 'STRATEGY 0: FAST', accent: 0xf97316, hex: '#fb923c', desc: 'No edge checks — every tri\npadded to its own quad' },
            { strategy: 1, cx: 400, title: 'STRATEGY 1: NEXT', accent: 0xfacc15, hex: '#fde047', desc: 'Checks only next triangle;\nmisses shuffled neighbors' },
            { strategy: 2, cx: 658, title: 'STRATEGY 2: ALL', accent: 0x22c55e, hex: '#4ade80', desc: 'Full edge-map lookup;\nmaximizes quad pairing!' }
        ];

        const bg = this.add.graphics();
        this.panelUI = [];

        this.panelSpecs.forEach(spec =>
        {
            const left = spec.cx - 118;
            bg.fillStyle(0x111827, 1);
            bg.fillRoundedRect(left, 68, 236, 466, 8);
            bg.lineStyle(1.5, spec.accent, 0.75);
            bg.strokeRoundedRect(left, 68, 236, 466, 8);

            this.add.text(spec.cx, 90, spec.title, {
                fontFamily: 'monospace',
                fontSize: '14px',
                fontStyle: 'bold',
                color: spec.hex
            }).setOrigin(0.5);

            this.add.text(spec.cx, 118, spec.desc, {
                fontFamily: 'monospace',
                fontSize: '10.5px',
                color: '#cbd5e1',
                align: 'center'
            }).setOrigin(0.5);

            const stats = this.add.text(spec.cx, 468, '', {
                fontFamily: 'monospace',
                fontSize: '11.5px',
                color: '#e2e8f0',
                align: 'center',
                lineSpacing: 4
            }).setOrigin(0.5);

            this.panelUI.push({ spec, stats, mesh: null });
        });

        this.wireGfx = this.add.graphics().setDepth(20);
        this.dimTexture = true;
        this.shuffleCount = 0;

        this.buildShuffledMeshes(42);

        this.input.on('pointerdown', () => this.reshuffle());
        this.input.keyboard.addKey('R').on('down', () => this.reshuffle());
        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.dimTexture = !this.dimTexture;
            this.panelUI.forEach(p => p.mesh.setAlpha(this.dimTexture ? 0.35 : 0.92));
        });

        this.add.text(400, 566, 'CLICK / R: RE-SHUFFLE TRIANGLE ORDER  |  SPACE: TOGGLE TEXTURE BRIGHTNESS', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5);
    }

    buildShuffledMeshes (seed)
    {
        const segs = 4;
        const cols = segs + 1;
        const half = 92;

        const baseVerts = [];
        for (let r = 0; r <= segs; r++)
        {
            for (let c = 0; c <= segs; c++)
            {
                baseVerts.push(
                    (c / segs) * half * 2 - half,
                    (r / segs) * half * 2 - half,
                    c / segs,
                    r / segs
                );
            }
        }

        //  Collect all 32 triangles of the 4x4 grid, then shuffle their order
        const tris = [];
        for (let r = 0; r < segs; r++)
        {
            for (let c = 0; c < segs; c++)
            {
                const a = r * cols + c;
                const b = a + 1;
                const d = a + cols;
                const e = d + 1;
                tris.push([ a, d, b, 0 ]);
                tris.push([ b, d, e, 0 ]);
            }
        }

        //  Deterministic LCG shuffle so initial view is reproducible and R creates fresh shuffles
        let s = seed;
        const rand = () =>
        {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 4294967296;
        };

        for (let i = tris.length - 1; i > 0; i--)
        {
            const j = Math.floor(rand() * (i + 1));
            const tmp = tris[i];
            tris[i] = tris[j];
            tris[j] = tmp;
        }

        const shuffledIndices = [];
        for (let i = 0; i < tris.length; i++)
        {
            shuffledIndices.push(tris[i][0], tris[i][1], tris[i][2], tris[i][3]);
        }

        this.baseVerts = baseVerts;

        //  Build one Mesh2D per strategy from the exact same shuffled input indices
        this.panelUI.forEach(panel =>
        {
            if (panel.mesh)
            {
                panel.mesh.destroy();
            }

            const mesh = this.add.mesh2d(panel.spec.cx, 286, 'grid', baseVerts.slice(), shuffledIndices.slice(), true)
                .buildOrderedIndices(panel.spec.strategy, true)
                .setAlpha(this.dimTexture ? 0.35 : 0.92)
                .setDepth(5);

            panel.mesh = mesh;

            //  Analyze actual mesh.indicesOrdered generated by Phaser
            const ord = mesh.indicesOrdered;
            let pairedQuads = 0;
            let degenerateQuads = 0;

            for (let i = 0; i < ord.length; i += 8)
            {
                //  Degenerate pad repeats vertex r as s (ord[i + 6] === ord[i + 5])
                if (ord[i + 6] === ord[i + 5])
                {
                    degenerateQuads++;
                }
                else
                {
                    pairedQuads++;
                }
            }

            const totalQuads = pairedQuads + degenerateQuads;
            const gpuIndices = totalQuads * 6;
            const savedPct = Math.round((1 - totalQuads / 32) * 100);

            panel.stats.setText([
                `Input Tris : 32`,
                `Paired Quads: ${pairedQuads}`,
                `Degenerate  : ${degenerateQuads}`,
                `GPU Quads   : ${totalQuads} (${gpuIndices} idx)`,
                savedPct > 0 ? `Saved ${savedPct}% GPU quads!` : '0% saved (2x bloat)'
            ]);
        });
    }

    reshuffle ()
    {
        this.shuffleCount++;
        this.buildShuffledMeshes(42 + this.shuffleCount * 997);
    }

    update (time)
    {
        const t = time * 0.0022;
        const g = this.wireGfx;
        g.clear();

        this.panelUI.forEach(panel =>
        {
            const mesh = panel.mesh;
            const v = mesh.vertices;
            const src = this.baseVerts;

            //  Gently wave vertex positions to prove ordered indices stay valid during deformation
            for (let i = 0; i < v.length; i += 4)
            {
                const bx = src[i];
                const by = src[i + 1];
                v[i] = bx + Math.sin(t + by * 0.028) * 6;
                v[i + 1] = by + Math.cos(t * 1.1 + bx * 0.028) * 6;
            }

            const ox = mesh.x;
            const oy = mesh.y;
            const ord = mesh.indicesOrdered;

            //  Color-code every quad emitted in mesh.indicesOrdered
            for (let i = 0; i < ord.length; i += 8)
            {
                const p = ord[i] * 4;
                const q = ord[i + 1] * 4;
                const r = ord[i + 2] * 4;
                const s = ord[i + 6] * 4;
                const isDegenerate = (ord[i + 6] === ord[i + 5]);

                if (isDegenerate)
                {
                    g.fillStyle(0xf97316, 0.22);
                    g.fillTriangle(
                        ox + v[p], oy + v[p + 1],
                        ox + v[q], oy + v[q + 1],
                        ox + v[r], oy + v[r + 1]
                    );
                    g.lineStyle(1.5, 0xf97316, 0.95);
                    g.strokeTriangle(
                        ox + v[p], oy + v[p + 1],
                        ox + v[q], oy + v[q + 1],
                        ox + v[r], oy + v[r + 1]
                    );
                }
                else
                {
                    //  Paired quad: two real triangles sharing edge q-r (ordered perimeter p -> q -> s -> r)
                    g.fillStyle(0x22c55e, 0.20);
                    g.fillTriangle(
                        ox + v[p], oy + v[p + 1],
                        ox + v[q], oy + v[q + 1],
                        ox + v[r], oy + v[r + 1]
                    );
                    g.fillTriangle(
                        ox + v[q], oy + v[q + 1],
                        ox + v[r], oy + v[r + 1],
                        ox + v[s], oy + v[s + 1]
                    );
                    g.lineStyle(1.8, 0x4ade80, 0.95);
                    g.strokePoints([
                        { x: ox + v[p], y: oy + v[p + 1] },
                        { x: ox + v[q], y: oy + v[q + 1] },
                        { x: ox + v[s], y: oy + v[s + 1] },
                        { x: ox + v[r], y: oy + v[r + 1] }
                    ], true);
                    g.lineStyle(1, 0x38bdf8, 0.45);
                    g.lineBetween(ox + v[q], oy + v[q + 1], ox + v[r], oy + v[r + 1]);
                }
            }
        });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
