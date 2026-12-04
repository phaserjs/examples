class Example extends Phaser.Scene
{
    angle = 0;
    spinning = true;
    centerX = 0;
    centerY = 0;
    orbs = [];

    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
    }

    create ()
    {
        //  Phaser background rendered BEFORE the raw WebGL Extern.
        this.add.image(400, 300, 'bg');

        //  Create raw WebGL Extern object sandwiched between Phaser layers.
        const extern = this.add.extern();
        const gl = this.sys.game.context;

        const vsSource = `
            attribute vec2 aPosition;
            attribute vec3 aColor;
            uniform float uAngle;
            uniform vec2 uOffset;
            uniform float uAspect;
            varying vec3 vColor;

            void main ()
            {
                float c = cos(uAngle);
                float s = sin(uAngle);
                vec2 rotated = vec2(
                    aPosition.x * c - aPosition.y * s,
                    aPosition.x * s + aPosition.y * c
                );
                rotated.x /= uAspect;
                gl_Position = vec4(rotated + uOffset, 0.0, 1.0);
                vColor = aColor;
            }
        `;

        const fsSource = `
            precision mediump float;
            varying vec3 vColor;

            void main ()
            {
                gl_FragColor = vec4(vColor, 1.0);
            }
        `;

        const program = this.compileProgram(gl, vsSource, fsSource);
        const aPosition = gl.getAttribLocation(program, 'aPosition');
        const aColor = gl.getAttribLocation(program, 'aColor');
        const uAngle = gl.getUniformLocation(program, 'uAngle');
        const uOffset = gl.getUniformLocation(program, 'uOffset');
        const uAspect = gl.getUniformLocation(program, 'uAspect');

        //  Interleaved [ x, y, r, g, b ] for an equilateral triangle.
        const radius = 0.56;
        const vertices = new Float32Array([
            0.0, radius, 1.0, 0.25, 0.45,
            -radius * 0.866, -radius * 0.5, 0.15, 0.92, 0.65,
            radius * 0.866, -radius * 0.5, 0.25, 0.62, 1.0
        ]);

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

        extern.render = (renderer, drawingContext) =>
        {
            renderer.glWrapper.updateBindingsFramebuffer({
                bindings: { framebuffer: drawingContext.framebuffer }
            }, true);

            gl.viewport(0, 0, drawingContext.width, drawingContext.height);
            gl.disable(gl.DEPTH_TEST);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

            if (gl.bindVertexArray)
            {
                gl.bindVertexArray(null);
            }

            gl.useProgram(program);
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

            gl.enableVertexAttribArray(aPosition);
            gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 20, 0);

            gl.enableVertexAttribArray(aColor);
            gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 20, 8);

            gl.uniform1f(uAngle, this.angle);
            gl.uniform2f(uOffset, this.centerX, this.centerY);
            gl.uniform1f(uAspect, drawingContext.width / drawingContext.height);

            gl.drawArrays(gl.TRIANGLES, 0, 3);

            gl.disableVertexAttribArray(aPosition);
            gl.disableVertexAttribArray(aColor);
        };

        this.events.once('shutdown', () =>
        {
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
        });

        //  Phaser sprites & text rendered cleanly AFTER the raw WebGL Extern.
        for (let i = 0; i < 8; i++)
        {
            const orb = this.add.image(400, 300, 'orb').setScale(1.4);
            this.orbs.push({ sprite: orb, phase: (i / 8) * Math.PI * 2 });
        }

        this.add.text(400, 22, 'Extern: Raw WebGL Triangle Between Phaser Layers', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 566, 'Move pointer: shift triangle  |  Click / SPACE: pause spin', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5);

        this.input.on('pointermove', (pointer) =>
        {
            this.centerX = ((pointer.x / 800) * 2 - 1) * 0.45;
            this.centerY = (1 - (pointer.y / 600) * 2) * 0.45;
        });

        const toggleSpin = () =>
        {
            this.spinning = !this.spinning;
        };

        this.input.on('pointerdown', toggleSpin);
        this.input.keyboard.on('keydown-SPACE', toggleSpin);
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
        if (this.spinning)
        {
            this.angle += delta * 0.0014;
        }

        const t = time * 0.0012;
        const cx = 400 + this.centerX * 400;
        const cy = 300 - this.centerY * 300;

        for (let i = 0; i < this.orbs.length; i++)
        {
            const item = this.orbs[i];
            const a = item.phase + t;
            item.sprite.x = cx + Math.cos(a) * 190;
            item.sprite.y = cy + Math.sin(a) * 190;
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#090d16',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
