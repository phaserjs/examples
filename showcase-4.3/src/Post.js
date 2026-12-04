//  The one filter on the Camera, which finishes every frame of the show: a lens (the colors pull apart
//  towards the edges), a vignette, film grain, a glitch which tears the picture into bands, and a flash.
//  It is a custom Phaser 4 filter: a Controller which holds the settings, and a render node which draws it.

const fragment = `
#pragma phaserTemplate(shaderName)
precision mediump float;

uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform float uTime;
uniform float uLens;
uniform float uVignette;
uniform float uGrain;
uniform float uGlitch;
uniform float uFlash;
uniform float uFade;
uniform float uScan;
uniform vec3 uFlashColor;

varying vec2 outTexCoord;

float hash (vec2 p)
{
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main ()
{
    vec2 uv = outTexCoord;

    //  The glitch: bands of the picture slide sideways, a different way each instant.
    if (uGlitch > 0.0)
    {
        float tick = floor(uTime * 24.0);
        float band = floor(uv.y * mix(6.0, 28.0, hash(vec2(tick, 3.0))));
        float slide = hash(vec2(band, tick)) - 0.5;

        uv.x += slide * uGlitch * 0.18 * step(0.55, hash(vec2(tick, band * 7.0)));
    }

    //  The lens: red and blue are read a little further from, and nearer to, the middle.
    vec2 centered = uv - 0.5;
    float far = dot(centered, centered);
    vec2 pull = centered * (uLens * (0.0006 + far * 0.007) + uGlitch * 0.02);

    vec4 base = texture2D(uMainSampler, uv);
    vec3 color = vec3(
        texture2D(uMainSampler, uv + pull).r,
        base.g,
        texture2D(uMainSampler, uv - pull).b
    );

    //  Faint scanlines.
    color *= 1.0 - uScan * (0.5 + 0.5 * sin(uv.y * uResolution.y * 3.14159));

    //  The vignette.
    color *= 1.0 - uVignette * smoothstep(0.18, 0.75, far);

    //  The grain.
    color += (hash(uv * uResolution + fract(uTime) * 91.7) - 0.5) * uGrain;

    //  The flash adds its color, and the fade takes the picture to black.
    color = mix(color, uFlashColor, uFlash);
    color *= 1.0 - uFade;

    gl_FragColor = vec4(color, 1.0);
}
`;

export class Post extends Phaser.Filters.Controller
{
    constructor (camera)
    {
        super(camera, 'FilterShowPost');

        this.time = 0;
        this.lens = 1;
        this.vignette = 0.55;
        this.grain = 0.035;
        this.glitch = 0;
        this.flash = 0;
        this.fade = 0;
        this.scan = 0;
        this.flashColor = [ 1, 1, 1 ];
    }

    //  A flash which dies away. Called on the big beats.
    hit (amount = 0.6, color = 0xffffff)
    {
        this.flash = Math.max(this.flash, amount);
        this.flashColor = [ (color >> 16 & 255) / 255, (color >> 8 & 255) / 255, (color & 255) / 255 ];
    }

    kick (amount = 0.6)
    {
        this.glitch = Math.max(this.glitch, amount);
    }

    update (delta)
    {
        const seconds = delta / 1000;

        this.time += seconds;
        this.flash = Math.max(0, this.flash - seconds * 2.4);
        this.glitch = Math.max(0, this.glitch - seconds * 3.2);
    }
}

export class FilterShowPost extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader
{
    constructor (manager)
    {
        super('FilterShowPost', manager, null, fragment);
    }

    setupUniforms (controller, drawingContext)
    {
        const programManager = this.programManager;

        programManager.setUniform('uResolution', [ drawingContext.width, drawingContext.height ]);
        programManager.setUniform('uTime', controller.time % 1000);
        programManager.setUniform('uLens', controller.lens);
        programManager.setUniform('uVignette', controller.vignette);
        programManager.setUniform('uGrain', controller.grain);
        programManager.setUniform('uGlitch', controller.glitch);
        programManager.setUniform('uFlash', controller.flash);
        programManager.setUniform('uFade', controller.fade);
        programManager.setUniform('uScan', controller.scan);
        programManager.setUniform('uFlashColor', controller.flashColor);
    }
}
