class Example extends Phaser.Scene
{
    elapsed = 0;
    tiltX = 0.35;
    tiltY = 0.0;
    warp = false;
    statusText;

    create ()
    {
        const extern = this.add.extern();
        const gl = this.sys.game.context;

        const vsSource = `
            attribute vec3 aOrbit;
            attribute vec3 aColor;
            uniform float uTime;
            uniform vec2 uTilt;
            uniform float uAspect;
            varying vec3 vColor;
            varying float vDepth;

            void main ()
            {
                float radius = aOrbit.x;
                float angle = aOrbit.y + uTime * aOrbit.z;
                float yOff = sin(angle * 2.0 + radius * 6.0) * 0.06;

                vec3 p = vec3(cos(angle) * radius, yOff, sin(angle) * radius);

                //  Apply X/Y orbital tilt.
                float cx = cos(uTilt.x);
                float sx = sin(uTilt.x);
                float cy = cos(uTilt.y);
                float sy = sin(uTilt.y);

                vec3 rx = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
                vec3 r = vec3(rx.x * cy + rx.z * sy, rx.y, -rx.x * sy + rx.z * cy);

                float z = r.z + 2.2;
                float scale = 1.65 / z;

                gl_Position = vec4((r.x * scale) / uAspect, r.y * scale, 0.0, 1.0);
                gl_PointSize = clamp(16.0 / z, 2.0, 18.0);
                vColor = aColor;
                vDepth = clamp(1.3 - z * 0.32, 0.25, 1.0);
            }
        `;

        const fsSource = `
            precision mediump float;
            varying vec3 vColor;
            varying float vDepth;

            void main ()
            {
                vec2 c = gl_PointCoord - vec2(0.5);
                float dist = length(c);
                if (dist > 0.5)
                {
                    discard;
                }
                float glow = pow(1.0 - dist * 2.0, 1.8);
                gl_FragColor = vec4(vColor * (0.6 + glow * 0.8), glow * vDepth);
            }
        `;

        const program = this.compileProgram(gl, vsSource, fsSource);
        const aOrbit = gl.getAttribLocation(program, 'aOrbit');
        const aColor = gl.getAttribLocation(program, 'aColor');
        const uTime = gl.getUniformLocation(program, 'uTime');
        const uTilt = gl.getUniformLocation(program, 'uTilt');
        const uAspect = gl.getUniformLocation(program, 'uAspect');

        //  Generate 1,400 spiral-arm GPU point sprites.
        const count = 1400;
        const data = new Float32Array(count * 6);
        const arms = 3;

        for (let i = 0; i < count; i++)
        {
            const arm = i % arms;
            const r = Math.pow(Math.random(), 0.72) * 1.15 + 0.05;
            const armAngle = (arm / arms) * Math.PI * 2;
            const spiral = r * 3.8 + (Math.random() - 0.5) * 0.55;
            const speed = 0.55 / (0.35 + r);

            const base = i * 6;
            data[base] = r;
            data[base + 1] = armAngle + spiral;
            data[base + 2] = speed;

            //  Warm core fading into cyan/violet spiral arms.
            const t = Math.min(1, r / 1.15);
            data[base + 3] = 1.0 - t * 0.65;
            data[base + 4] = 0.78 - t * 0.12;
            data[base + 5] = 0.45 + t * 0.55;
        }

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

        extern.render = (renderer, drawingContext) =>
        {
            renderer.glWrapper.updateBindingsFramebuffer({
                bindings: { framebuffer: drawingContext.framebuffer }
            }, true);

            gl.viewport(0, 0, drawingContext.width, drawingContext.height);
            gl.disable(gl.DEPTH_TEST);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

            if (gl.bindVertexArray)
            {
                gl.bindVertexArray(null);
            }

            gl.useProgram(program);
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

            gl.enableVertexAttribArray(aOrbit);
            gl.vertexAttribPointer(aOrbit, 3, gl.FLOAT, false, 24, 0);

            gl.enableVertexAttribArray(aColor);
            gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 24, 12);

            gl.uniform1f(uTime, this.elapsed);
            gl.uniform2f(uTilt, this.tiltX, this.tiltY);
            gl.uniform1f(uAspect, drawingContext.width / drawingContext.height);

            gl.drawArrays(gl.POINTS, 0, count);

            gl.disableVertexAttribArray(aOrbit);
            gl.disableVertexAttribArray(aColor);
        };

        this.events.once('shutdown', () =>
        {
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
        });

        this.add.text(400, 20, 'Extern: 1,400 Raw WebGL gl.POINTS Galaxy', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 566, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.updateStatus();

        this.input.on('pointermove', (pointer) =>
        {
            this.tiltY = ((pointer.x / 800) - 0.5) * 1.4;
            this.tiltX = 0.2 + ((pointer.y / 600) - 0.5) * 1.2;
        });

        const toggleWarp = () =>
        {
            this.warp = !this.warp;
            this.updateStatus();
        };

        this.input.on('pointerdown', toggleWarp);
        this.input.keyboard.on('keydown-SPACE', toggleWarp);
    }

    updateStatus ()
    {
        this.statusText.setText(
            `Additive gl.POINTS  |  Speed: ${this.warp ? 'HYPER (3x)' : 'NORMAL (1x)'}  |  Move pointer: tilt  |  Click / SPACE: toggle speed`
        );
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
        this.elapsed += delta * (this.warp ? 0.003 : 0.001);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#050811',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
