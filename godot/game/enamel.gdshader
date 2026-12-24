shader_type spatial;
render_mode cull_disabled, specular_disabled;
// The GLB paint is linear. Compatibility renders into an sRGB framebuffer.
void fragment(){
	ALBEDO = pow(COLOR.rgb,vec3(0.45455));
}
