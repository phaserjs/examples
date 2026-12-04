class Example extends Phaser.Scene
{
    elapsed = 0;
    pointerUV = [ 0.5, 0.5 ];
    palette = 0;
    paletteText;
    hero;

    preload ()
    {
        this.load.image('contra', 'assets/pics/contra3.png');
    }

    create ()
    {
        //  Full-screen raw WebGL plasma drawn via Extern behind Phaser Game Objects.
        const extern = this.add.extern();
        const gl = this.sys.game.context;

        const vsSource = `
            attribute vec2 aPos;
            varying vec2 vUv;

            void main ()
            {
                vUv = aPos * 0.5 + 0.5;
                gl_Position = vec4(aPos, 0.0, 1.0);
            }
        `;

        const fsSource = `
            precision mediump float;
            varying vec2 vUv;
            uniform float uTime;
            uniform vec2 uPointer;
            uniform float uPalette;

            void main ()
            {
                vec2 p = vUv * 2.0 - 1.0;
                p.x *= 1.3333;
                vec2 m = uPointer * 2.0 - 1.0;
                m.x *= 1.3333;

                float d = length(p - m);
                float v = sin(p.x * 4.5 + uTime * 1.4)
                        + sin(p.y * 4.0 - uTime * 1.1)
                        + sin((p.x + p.y) * 3.5 + uTime)
                        + sin(d * 10.0 - uTime * 2.6);
                v *= 0.25;

                vec3 col;
                if (uPalette < 0.5)
                {
                    col = vec3(
                        0.5 + 0.5 * sin(3.14159 * v + 0.0),
                        0.5 + 0.5 * sin(3.14159 * v + 2.0),
                        0.5 + 0.5 * sin(3.14159 * v + 4.0)
                    );
                }
                else if (uPalette < 1.5)
                {
                    col = vec3(
                        0.6 + 0.4 * sin(3.14159 * v + 0.4),
                        0.3 + 0.35 * sin(3.14159 * v + 1.2),
                        0.15 + 0.25 * cos(3.14159 * v)
                    );
                }
                else
                {
                    col = vec3(
                        0.1 + 0.2 * sin(3.14159 * v),
                        0.5 + 0.45 * sin(3.14159 * v + 1.0),
                        0.6 + 0.4 * cos(3.14159 * v + 0.5)
                    );
                }

                gl_FragColor = vec4(col * 0.78, 1.0);
            }
        `;

        const program = this.compileProgram(gl, vsSource, fsSource);
        const aPos = gl.getAttribLocation(program, 'aPos');
        const uTime = gl.getUniformLocation(program, 'uTime');
        const uPointer = gl.getUniformLocation(program, 'uPointer');
        const uPalette = gl.getUniformLocation(program, 'uPalette');

        const quad = new Float32Array([ -1, -1, 1, -1, -1, 1, 1, 1 ]);
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

        extern.render = (renderer, drawingContext) =>
        {
            renderer.glWrapper.updateBindingsFramebuffer({
                bindings: { framebuffer: drawingContext.framebuffer }
            }, true);

            gl.viewport(0, 0, drawingContext.width, drawingContext.height);
            gl.disable(gl.DEPTH_TEST);

            if (gl.bindVertexArray)
            {
                gl.bindVertexArray(null);
            }

            gl.useProgram(program);
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.enableVertexAttribArray(aPos);
            gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

            gl.uniform1f(uTime, this.elapsed);
            gl.uniform2f(uPointer, this.pointerUV[0], this.pointerUV[1]);
            gl.uniform1f(uPalette, this.palette);

            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

            gl.disableVertexAttribArray(aPos);
        };

        this.events.once('shutdown', () =>
        {
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
        });

        //  Foreground Phaser Sprite and HUD cleanly layered on top.
        this.hero = this.add.image(400, 315, 'contra').setScale(1.25);

        this.add.text(400, 20, 'Extern: Raw WebGL GLSL Plasma Backdrop', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5, 0);

        this.paletteText = this.add.text(400, 566, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#000000aa',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.updateLabel();

        this.input.on('pointermove', (pointer) =>
        {
            this.pointerUV[0] = pointer.x / 800;
            this.pointerUV[1] = 1 - (pointer.y / 600);
        });

        const nextPalette = () =>
        {
            this.palette = (this.palette + 1) % 3;
            this.updateLabel();
        };

        this.input.on('pointerdown', nextPalette);
        this.input.keyboard.on('keydown-SPACE', nextPalette);
    }

    updateLabel ()
    {
        const names = [ 'Neon Spectrum', 'Solar Lava', 'Deep Ocean' ];
        this.paletteText.setText(`Palette: ${names[this.palette]}  |  Move pointer: warp  |  Click / SPACE: next palette`);
    }

    compileProgram (gl, vsSource, fsSource)
    {
        const vs = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vs, vsSource);
        gl.compileShader(vs);

        const fs = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fs, fsSource);
        gl.compileShader(fs);

        const program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        gl.deleteShader(vs);
        gl.deleteShader(fs);

        return program;
    }

    update (time, delta)
    {
        this.elapsed += delta * 0.001;
        this.hero.y = 315 + Math.sin(this.elapsed * 2.2) * 16;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
