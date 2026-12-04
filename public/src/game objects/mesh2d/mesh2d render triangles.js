//  Mesh2D setRenderAsTriangles — demonstrates the live WebGL batching trade-off between
//  quad batching (shares draw calls with surrounding sprites) and the triangle render node
//  (splits sprite batching, but renders dynamic triangle topology with zero quad padding).

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grid', 'assets/pics/uv-grid.jpg');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.image('orbPink', 'assets/sprites/orb-red.png');
    }

    create ()
    {
        //  Layer 1 (BEFORE Mesh2D): 6 orbiting blue orbs in the quad batch
        this.beforeSprites = [];
        for (let i = 0; i < 6; i++)
        {
            const s = this.add.image(250, 310, 'orbBlue').setScale(1.45).setDepth(2);
            this.beforeSprites.push({ sprite: s, angle: (i / 6) * Math.PI * 2 });
        }

        //  Layer 2 (MIDDLE): dynamic-topology radial fan Mesh2D whose triangle count changes live
        this.sliceCount = 16;
        this.mesh = this.add.mesh2d(250, 310, 'grid', [], [], true)
            .setRenderAsTriangles(true)
            .setDepth(5);

        this.rebuildDynamicFan(0);

        //  Layer 3 (AFTER Mesh2D): 6 orbiting pink orbs in the quad batch
        //  When renderAsTriangles = false, Layers 1 + 2 + 3 merge into ONE draw call!
        //  When renderAsTriangles = true, Layer 2 uses BatchHandlerTri and splits the batch!
        this.afterSprites = [];
        for (let i = 0; i < 6; i++)
        {
            const s = this.add.image(250, 310, 'orbPink').setScale(1.45).setDepth(8);
            this.afterSprites.push({ sprite: s, angle: (i / 6) * Math.PI * 2 + 0.5 });
        }

        //  Wireframe overlay for the dynamic mesh
        this.wireGfx = this.add.graphics().setDepth(12);
        this.showWireframe = true;

        //  Instrument renderer.drawElements cleanly to measure REAL WebGL draw calls per frame
        this.drawCallsLastFrame = 0;
        this.drawCallsThisFrame = 0;
        this.indicesDrawnThisFrame = 0;
        this.indicesDrawnLastFrame = 0;

        const renderer = this.renderer;
        const origDrawElements = renderer.drawElements.bind(renderer);

        renderer.drawElements = (drawingContext, textures, program, vao, count, offset, topology) =>
        {
            this.drawCallsThisFrame++;
            this.indicesDrawnThisFrame += count;
            return origDrawElements(drawingContext, textures, program, vao, count, offset, topology);
        };

        const onPreRender = () =>
        {
            this.drawCallsThisFrame = 0;
            this.indicesDrawnThisFrame = 0;
        };

        const onPostRender = () =>
        {
            this.drawCallsLastFrame = this.drawCallsThisFrame;
            this.indicesDrawnLastFrame = this.indicesDrawnThisFrame;
        };

        renderer.on(Phaser.Renderer.Events.PRE_RENDER, onPreRender);
        renderer.on(Phaser.Renderer.Events.POST_RENDER, onPostRender);

        const restoreDraw = () =>
        {
            renderer.drawElements = origDrawElements;
            renderer.off(Phaser.Renderer.Events.PRE_RENDER, onPreRender);
            renderer.off(Phaser.Renderer.Events.POST_RENDER, onPostRender);
        };
        this.events.once('shutdown', restoreDraw);
        this.events.once('destroy', restoreDraw);

        //  Header & right-hand live WebGL Batching Inspector panel
        this.add.text(400, 24, 'Mesh2D: Quad Batching vs. setRenderAsTriangles(true)', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 48, 'Mesh2D sits between blue (before) & pink (after) sprites — toggle mode to watch draw calls!', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#94a3b8'
        }).setOrigin(0.5).setDepth(20);

        const panel = this.add.graphics().setDepth(18);
        panel.fillStyle(0x111827, 0.94);
        panel.fillRoundedRect(468, 76, 308, 456, 10);
        panel.lineStyle(1.5, 0x38bdf8, 0.75);
        panel.strokeRoundedRect(468, 76, 308, 456, 10);

        this.modeTitle = this.add.text(622, 102, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fbbf24'
        }).setOrigin(0.5).setDepth(20);

        this.modeBadge = this.add.text(622, 126, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#94a3b8'
        }).setOrigin(0.5).setDepth(20);

        this.metricsText = this.add.text(486, 158, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e2e8f0',
            lineSpacing: 6
        }).setDepth(20);

        //  Visual pipeline batching diagram inside the inspector card
        this.diagramGfx = this.add.graphics().setDepth(19);
        this.diagramLabels = [
            this.add.text(622, 342, 'LAYER 1: 6 BLUE SPRITES (QUAD)', { fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#7dd3fc' }).setOrigin(0.5).setDepth(20),
            this.add.text(622, 392, '', { fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#fde047' }).setOrigin(0.5).setDepth(20),
            this.add.text(622, 442, 'LAYER 3: 6 PINK SPRITES (QUAD)', { fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#f9a8d4' }).setOrigin(0.5).setDepth(20),
            this.add.text(622, 496, '', { fontFamily: 'monospace', fontSize: '11.5px', fontStyle: 'bold', color: '#4ade80', align: 'center' }).setOrigin(0.5).setDepth(20)
        ];

        //  Clickable toggle button
        this.toggleBtn = this.add.rectangle(250, 502, 290, 32, 0x1d4ed8, 0.9)
            .setStrokeStyle(1.5, 0x93c5fd)
            .setDepth(20)
            .setInteractive({ useHandCursor: true });

        this.toggleBtnText = this.add.text(250, 502, 'CLICK / SPACE: SWITCH RENDER MODE', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5).setDepth(21);

        this.toggleBtn.on('pointerdown', (pointer, lx, ly, event) =>
        {
            event.stopPropagation();
            this.toggleMode();
        });

        this.input.on('pointerdown', () => this.toggleMode());
        this.input.keyboard.addKey('SPACE').on('down', () => this.toggleMode());
        this.input.keyboard.addKey('W').on('down', () =>
        {
            this.showWireframe = !this.showWireframe;
        });

        this.input.keyboard.addKey('UP').on('down', () =>
        {
            this.sliceCount = Math.min(48, this.sliceCount + 4);
        });

        this.input.keyboard.addKey('DOWN').on('down', () =>
        {
            this.sliceCount = Math.max(6, this.sliceCount - 4);
        });

        this.add.text(400, 568, 'CLICK / SPACE: TOGGLE renderAsTriangles  |  UP/DOWN: TRIANGLE COUNT  |  W: WIREFRAME', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(20);
    }

    toggleMode ()
    {
        this.mesh.setRenderAsTriangles(!this.mesh.renderAsTriangles);
    }

    rebuildDynamicFan (t)
    {
        //  Dynamically rebuild vertex & triangle topology every frame (starburst ripple fan)
        const n = this.sliceCount;
        const vertices = [ 0, 0, 0.5, 0.5 ];
        const indices = [];

        for (let i = 0; i < n; i++)
        {
            const a = (i / n) * Math.PI * 2 + t * 0.45;
            const pulse = 1 + Math.sin(a * 5 - t * 3.2) * 0.22;
            const rad = 112 * pulse;
            const x = Math.cos(a) * rad;
            const y = Math.sin(a) * rad;
            const u = 0.5 + Math.cos(a) * 0.48;
            const v = 0.5 + Math.sin(a) * 0.48;
            vertices.push(x, y, u, v);

            const next = ((i + 1) % n) + 1;
            indices.push(0, i + 1, next, 0);
        }

        this.mesh.vertices = vertices;
        this.mesh.indices = indices;
    }

    update (time)
    {
        const t = time / 1000;

        this.rebuildDynamicFan(t);

        //  Orbit the surrounding sprites before and after the Mesh2D in depth order
        this.beforeSprites.forEach(item =>
        {
            const a = item.angle + t * 0.7;
            item.sprite.x = 250 + Math.cos(a) * 168;
            item.sprite.y = 310 + Math.sin(a) * 145;
            item.sprite.angle = t * 60;
        });

        this.afterSprites.forEach(item =>
        {
            const a = item.angle - t * 0.85;
            item.sprite.x = 250 + Math.cos(a) * 102;
            item.sprite.y = 310 + Math.sin(a) * 86;
            item.sprite.angle = -t * 80;
        });

        //  Optional triangle wireframe overlay
        const wg = this.wireGfx;
        wg.clear();
        if (this.showWireframe)
        {
            const v = this.mesh.vertices;
            const ind = this.mesh.indices;
            const ox = this.mesh.x;
            const oy = this.mesh.y;
            wg.lineStyle(1, this.mesh.renderAsTriangles ? 0xfbbf24 : 0x4ade80, 0.75);
            for (let i = 0; i < ind.length; i += 4)
            {
                const a = ind[i] * 4;
                const b = ind[i + 1] * 4;
                const c = ind[i + 2] * 4;
                wg.strokeTriangle(
                    ox + v[a], oy + v[a + 1],
                    ox + v[b], oy + v[b + 1],
                    ox + v[c], oy + v[c + 1]
                );
            }
        }

        //  Update live metrics and pipeline batching diagram
        const triMode = this.mesh.renderAsTriangles;
        const meshGpuIndices = triMode ? (this.sliceCount * 3) : (this.sliceCount * 6);

        this.modeTitle.setText(triMode ? 'renderAsTriangles: true' : 'renderAsTriangles: false');
        this.modeTitle.setColor(triMode ? '#fbbf24' : '#4ade80');
        this.modeBadge.setText(triMode ? 'BatchHandlerTri (gl.TRIANGLES)' : 'BatchHandlerQuad (Batched w/ Sprites)');

        this.metricsText.setText([
            `Live drawElements : ${this.drawCallsLastFrame} / frame`,
            `Dynamic Triangles : ${this.sliceCount}`,
            `Mesh GPU Indices  : ${meshGpuIndices} (${triMode ? '3/tri' : '6/tri pad'})`,
            `Sprite Batching   : ${triMode ? 'SPLIT (+2 calls)' : 'MERGED (1 batch)'}`,
            `Best For          : ${triMode ? 'Dynamic topology' : 'Static topology'}`
        ]);

        //  Draw visual batch grouping brackets
        const dg = this.diagramGfx;
        dg.clear();

        if (triMode)
        {
            //  Three separate boxes (batch split!)
            dg.fillStyle(0x1e293b, 0.9);
            dg.fillRoundedRect(490, 326, 264, 32, 6);
            dg.fillRoundedRect(490, 376, 264, 32, 6);
            dg.fillRoundedRect(490, 426, 264, 32, 6);

            dg.lineStyle(1.5, 0x38bdf8, 0.9);
            dg.strokeRoundedRect(490, 326, 264, 32, 6);
            dg.lineStyle(2, 0xfbbf24, 1);
            dg.strokeRoundedRect(490, 376, 264, 32, 6);
            dg.lineStyle(1.5, 0xf472b6, 0.9);
            dg.strokeRoundedRect(490, 426, 264, 32, 6);

            this.diagramLabels[1].setText('LAYER 2: MESH2D (TRIANGLES NODE)').setColor('#fde047');
            this.diagramLabels[3].setText('3 SEPARATE BATCHES\n(Zero quad padding on dynamic mesh)').setColor('#fbbf24');
        }
        else
        {
            //  One unified green container showing all 3 layers merged into one quad batch!
            dg.fillStyle(0x064e3b, 0.45);
            dg.fillRoundedRect(486, 322, 272, 140, 8);
            dg.lineStyle(2, 0x4ade80, 1);
            dg.strokeRoundedRect(486, 322, 272, 140, 8);

            this.diagramLabels[1].setText('LAYER 2: MESH2D (QUAD BATCH)').setColor('#86efac');
            this.diagramLabels[3].setText('ALL 3 LAYERS MERGED INTO 1 BATCH!\n(2x indices unless ordered)').setColor('#4ade80');
        }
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
