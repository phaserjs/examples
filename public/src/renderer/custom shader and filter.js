//  A Shader Game Object and a custom Filter, side by side.
//
//  Left: a Shader draws a picture through its own fragment shader, with ripples
//  animated by a uniform. Two shader additions change the program while it runs:
//  Scanlines is switched on and off, and Ripples is renamed and rewritten to
//  change a compile-time constant. Each new combination compiles one program,
//  which is cached, so the count only grows the first time you reach it.
//
//  Right: a custom Filter draws an outline around an image. Its Controller
//  works out how much padding the outline needs. Turn the padding off and the
//  outline is cut off at the edges of the image.

const rippleFrag = `
#pragma phaserTemplate(shaderName)

precision mediump float;

#pragma phaserTemplate(fragmentDefine)

#ifndef RIPPLES
#define RIPPLES 4.0
#endif

uniform sampler2D uPicture;
uniform float uTime;

varying vec2 outTexCoord;

#pragma phaserTemplate(fragmentHeader)

void main ()
{
    vec2 offset = outTexCoord - 0.5;
    float wave = sin(length(offset) * RIPPLES * 6.2832 - uTime * 2.0) * 0.012;
    vec2 uv = outTexCoord + normalize(offset + 0.0001) * wave;

    vec4 fragColor = texture2D(uPicture, uv);

    #pragma phaserTemplate(fragmentProcess)

    gl_FragColor = fragColor;
}
`;

const outlineFrag = `
#pragma phaserTemplate(shaderName)

precision mediump float;

uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform float uThickness;
uniform vec3 uColor;

varying vec2 outTexCoord;

#pragma phaserTemplate(fragmentHeader)

void main ()
{
    vec4 base = boundedSampler(uMainSampler, outTexCoord);
    vec2 texel = uThickness / uResolution;
    float alpha = 0.0;

    for (float i = 0.0; i < 16.0; i++)
    {
        float angle = i * 0.3927;
        alpha = max(alpha, boundedSampler(uMainSampler, outTexCoord + vec2(cos(angle), sin(angle)) * texel).a);
    }

    vec4 outline = vec4(uColor, 1.0) * alpha;

    gl_FragColor = base + outline * (1.0 - base.a);
}
`;

//  The Controller holds the settings. It's what you add to a filter list.
class OutlineController extends Phaser.Filters.Controller
{
    constructor (camera)
    {
        super(camera, 'FilterOutline');

        this.thickness = 6;
        this.color = [ 1, 0.85, 0.2 ];

        //  Every Controller starts with a padding override of zero.
        //  Null hands the padding to getPadding below.
        this.setPaddingOverride(null);
    }

    getPadding ()
    {
        const override = this.paddingOverride;

        if (override)
        {
            this.currentPadding.setTo(override.x, override.y, override.width, override.height);

            return override;
        }

        const padding = this.currentPadding;
        const size = Math.ceil(this.thickness);

        padding.left = -size;
        padding.top = -size;
        padding.right = size;
        padding.bottom = size;

        return padding;
    }
}

//  The render node runs the shader. The renderer makes one, the first time a Controller asks for it.
class FilterOutline extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader
{
    constructor (manager)
    {
        super('FilterOutline', manager, null, outlineFrag);
    }

    setupUniforms (controller, drawingContext)
    {
        const programManager = this.programManager;

        programManager.setUniform('uResolution', [ drawingContext.width, drawingContext.height ]);
        programManager.setUniform('uThickness', controller.thickness);
        programManager.setUniform('uColor', controller.color);
    }
}

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('brilliance', 'assets/pics/brilliance-jim-sachs.png');
        this.load.image('crab', 'assets/tests/pipeline/crab.png');
    }

    create ()
    {
        this.scanlines = false;
        this.ripples = 4;

        this.shader = this.add.shader({
            name: 'Ripples',
            fragmentSource: rippleFrag,
            shaderAdditions: [
                {
                    name: 'Ripples_4',
                    tags: [ 'RIPPLES' ],
                    additions: {
                        fragmentDefine: '#define RIPPLES 4.0'
                    }
                },
                {
                    name: 'Scanlines',
                    additions: {
                        fragmentProcess: 'fragColor.rgb *= 0.7 + 0.3 * sin(gl_FragCoord.y * 1.5708);'
                    },
                    disable: true
                }
            ],
            initialUniforms: {
                uPicture: 0
            },
            setupUniforms: (setUniform) =>
            {
                setUniform('uTime', this.time.now / 1000);
            },
            updateShaderConfig: (drawingContext, shader, renderNode) =>
            {
                const programManager = renderNode.programManager;

                programManager.getAddition('Scanlines').disable = !this.scanlines;

                //  A program is cached by the names of its additions, so a new name is what makes it compile
                const ripples = programManager.getAdditionsByTag('RIPPLES')[0];
                const name = `Ripples_${this.ripples}`;

                if (ripples.name !== name)
                {
                    ripples.name = name;
                    ripples.additions.fragmentDefine = `#define RIPPLES ${this.ripples}.0`;
                }
            }
        }, 210, 290, 340, 340, [ 'brilliance' ]);

        //  Register the filter's render node once. A restarted Scene finds it already there.
        const renderNodes = this.renderer.renderNodes;

        if (!renderNodes.hasNode('FilterOutline'))
        {
            renderNodes.addNodeConstructor('FilterOutline', FilterOutline);
        }

        this.crab = this.add.image(600, 290, 'crab').enableFilters();

        this.outline = this.crab.filters.internal.add(new OutlineController(this.crab.filterCamera));

        //  Words

        const style = { fontFamily: 'Arial', fontSize: 16, color: '#ffffff' };

        this.add.text(400, 26, 'A Shader and a custom Filter', { fontFamily: 'Arial Black', fontSize: 24, color: '#ffe066' }).setOrigin(0.5);
        this.add.text(210, 84, 'Shader', style).setOrigin(0.5);
        this.add.text(600, 84, 'Filter on an Image', style).setOrigin(0.5);

        const infoStyle = { ...style, align: 'center' };

        this.shaderInfo = this.add.text(210, 486, '', infoStyle).setOrigin(0.5, 0);
        this.filterInfo = this.add.text(600, 486, '', infoStyle).setOrigin(0.5, 0);

        this.add.text(400, 566, 'S scanlines   UP / DOWN ripples   LEFT / RIGHT thickness   P padding   or click either one', { fontFamily: 'Arial', fontSize: 14, color: '#a0a8c0' }).setOrigin(0.5);

        //  Controls

        const keyboard = this.input.keyboard;

        keyboard.on('keydown-S', () => this.toggleScanlines());
        keyboard.on('keydown-UP', () => this.setRipples(this.ripples + 1));
        keyboard.on('keydown-DOWN', () => this.setRipples(this.ripples - 1));
        keyboard.on('keydown-LEFT', () => this.setThickness(this.outline.thickness - 1));
        keyboard.on('keydown-RIGHT', () => this.setThickness(this.outline.thickness + 1));
        keyboard.on('keydown-P', () => this.togglePadding());

        this.shader.setInteractive().on('pointerup', () => this.toggleScanlines());
        this.crab.setInteractive().on('pointerup', () => this.togglePadding());

        this.showInfo();
    }

    toggleScanlines ()
    {
        this.scanlines = !this.scanlines;

        this.showInfo();
    }

    setRipples (value)
    {
        this.ripples = Phaser.Math.Clamp(value, 1, 9);

        this.showInfo();
    }

    setThickness (value)
    {
        this.outline.thickness = Phaser.Math.Clamp(value, 0, 12);

        this.showInfo();
    }

    togglePadding ()
    {
        if (this.outline.paddingOverride)
        {
            this.outline.setPaddingOverride(null);
        }
        else
        {
            //  No arguments sets the padding to zero
            this.outline.setPaddingOverride();
        }

        this.showInfo();
    }

    showInfo ()
    {
        //  Wait a frame, so the programs count includes any program this change compiles
        this.time.delayedCall(50, () =>
        {
            const programs = Object.keys(this.shader.renderNode.programManager.programs).length;

            this.shaderInfo.setText([
                `Scanlines: ${this.scanlines ? 'on' : 'off'}   Ripples: ${this.ripples}`,
                `Programs compiled: ${programs}`
            ]);
        });

        this.filterInfo.setText([
            `Thickness: ${this.outline.thickness}px`,
            `Padding: ${this.outline.paddingOverride ? 'none' : 'automatic'}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
