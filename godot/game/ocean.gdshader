shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never;
uniform sampler2D depth_map : hint_depth_texture, repeat_disable, filter_nearest;
uniform float clock;
varying vec3 pos;

float hash(vec2 p){
	vec3 p3=fract(vec3(p.xyx)*.1031);
	p3+=dot(p3,p3.yzx+33.33);
	return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
	vec2 k=floor(p), f=fract(p);
	f=f*f*(3.-2.*f);
	return mix(mix(hash(k),hash(k+vec2(1,0)),f.x),mix(hash(k+vec2(0,1)),hash(k+1.),f.x),f.y);
}
void vertex(){
	pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
void fragment(){
	float depth=texture(depth_map,SCREEN_UV).r;
	vec3 ndc=vec3(SCREEN_UV,depth)*2.-1.;
	vec4 view=INV_PROJECTION_MATRIX*vec4(ndc,1.);
	float bed=max(0.,VERTEX.z-view.z/view.w);
	float t=clock*.37;
	vec2 p=pos.xz;
	float n=noise(p*1.8+vec2(t,-t));
	float w=noise(p*vec2(.62,2.)-t*.62);
	float f=noise(p*vec2(.94,10.)+vec2(.41*t,-t)+w*.5);
	float d=length(p*vec2(1.,1.3))+2.04*pos.y;
	float shoal=1.-smoothstep(5.8,10.2,d+w*.95);
	vec3 col=mix(vec3(.018,.12,.216),vec3(.035,.34,.512),1.-smoothstep(7.,20.,d));
	col=mix(col,vec3(.054,.765,.75),max(shoal,.73*(1.-smoothstep(0.,1.75,bed))));
	col+=vec3(.009,.078,.091)*(w-.5+smoothstep(.55,.68,w)*.56);
	float line=bed+.15*sin(n*7.+t*3.)+.12*(f-.5);
	col=mix(col,vec3(.62,.98,.94),.88*(1.-smoothstep(.12,.37,line)));
	col=mix(col,vec3(.91,1.,1.),.7*(1.-smoothstep(.022,.09,abs(line-.49)))*smoothstep(.4,.9,n));
	col+=vec3(.13,.34,.38)*smoothstep(.754,.851,f)*(.35+.5*w);
	col=mix(col,vec3(1.,1.,.88),smoothstep(.85,.972,f)*smoothstep(.27,.86,n));
	ALBEDO=col;
	ALPHA=mix(.84,1.,clamp(bed*.46+.65,0.,1.));
}
