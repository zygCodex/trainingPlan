<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch, useId } from 'vue';
import { actionMuscles, muscleGroups, muscleName, muscleNotes } from '../data/muscles';
const props = defineProps({ action: Object });
const root = ref(null), canvasHost = ref(null), selected = ref(''), showBones = ref(true);
const status = ref('loading'), error = ref('');
const selectId = useId();
const target = computed(() => actionMuscles[props.action?.id] || { primary: [], secondary: [] });
const selectedMuscle = computed(() => muscleGroups.find(m => m.id === selected.value));
const isWarmup = computed(() => props.action?.id.startsWith('W'));
const rear = new Set(['deltoidRear','triceps','trapsUpper','trapsMid','rhomboids','rotatorCuff','teresMajor','lats','erectors','glutes','gluteMed','hamstrings','calves','soleus']);
let scene, observer, active = false, generation = 0;
function preferredBack() {
  return selected.value ? rear.has(selected.value) : target.value.primary.length > 0 && target.value.primary.filter(id => rear.has(id)).length >= target.value.primary.length / 2;
}
function update() {
  scene?.highlight(props.action ? target.value.primary : selected.value ? [selected.value] : [], target.value.secondary, props.action ? selected.value : '');
  scene?.skeleton(showBones.value);
}
function choose(id) {
  selected.value = id;
  if (id) scene?.view(rear.has(id));
  update();
}
async function activate() {
  active = true;
  const token = ++generation;
  status.value = 'loading'; error.value = '';
  try {
    const { createMuscleScene } = await import('../three/muscleScene');
    if (!active || token !== generation) return;
    scene = createMuscleScene(canvasHost.value, id => { selected.value = id; update(); });
    status.value = 'ready'; scene.view(preferredBack()); update();
  } catch {
    if (!active || token !== generation) return;
    status.value = 'error'; error.value = '当前浏览器未能显示 3D 模型。可尝试开启硬件加速后重试，下方肌群名称仍可查看。';
  }
}
function deactivate() { active = false; generation++; scene?.dispose(); scene = undefined; }
watch([target, selected, showBones], update);
watch(() => props.action?.id, () => { selected.value = ''; scene?.view(preferredBack()); update(); });
onMounted(() => {
  observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) { if (!active) activate(); }
    else deactivate();
  }, { rootMargin: '120px' });
  observer.observe(root.value);
});
onBeforeUnmount(() => { observer?.disconnect(); deactivate(); });
</script>
<template>
  <section ref="root" class="muscle-viewer" :class="{ 'muscle-atlas': !action }" :aria-label="action ? `${action.name}的肌肉示意` : '全身肌肉图谱'">
    <div class="muscle-heading">
      <div><p class="eyebrow">MUSCLE ATLAS / 3D</p><h3>{{ action ? '这一练，练到哪里？' : '认识你的每一份力量。' }}</h3></div>
      <span class="muscle-model-tag">可交互 3D</span>
    </div>
    <div class="muscle-layout">
      <div class="muscle-stage">
        <div class="muscle-stage-label" aria-hidden="true"><span>全身肌群</span><span>ANATOMY STUDY</span></div>
        <div ref="canvasHost" class="muscle-canvas"></div>
        <p v-if="status === 'loading'" class="muscle-loading" role="status">正在准备 3D 模型…</p>
        <div v-if="error" class="muscle-error" role="status"><p>{{ error }}</p><button class="text-button" @click="deactivate(); activate()">重试加载 ↻</button></div>
        <p class="muscle-drag-hint">拖动旋转 · 双指或滚轮缩放 · 点选肌肉</p>
        <div class="muscle-controls" role="group" aria-label="模型视角">
          <button :disabled="status !== 'ready'" @click="scene?.view(false)">正面</button>
          <button :disabled="status !== 'ready'" @click="scene?.view(true)">背面</button>
          <button :disabled="status !== 'ready'" aria-label="向左旋转模型" @click="scene?.rotate(-Math.PI / 6)">↶</button>
          <button :disabled="status !== 'ready'" aria-label="向右旋转模型" @click="scene?.rotate(Math.PI / 6)">↷</button>
          <button :disabled="status !== 'ready'" aria-label="放大模型" @click="scene?.zoom(.85)">＋</button>
          <button :disabled="status !== 'ready'" aria-label="缩小模型" @click="scene?.zoom(1.15)">−</button>
        </div>
      </div>
      <div class="muscle-info">
        <div class="muscle-legend"><span><i class="muscle-primary"></i>{{ action ? (isWarmup ? '主要活动／伸展' : '主要目标') : '选中肌群' }}</span><span v-if="action"><i class="muscle-secondary"></i>辅助参与</span><span><i></i>其他肌群</span></div>
        <template v-if="action">
          <div class="muscle-targets"><h4>{{ isWarmup ? '活动与伸展区域' : '主要目标肌群' }}</h4><div class="muscle-chips"><button v-for="id in target.primary" :key="id" :aria-pressed="selected === id" class="muscle-primary" @click="choose(id)">{{ muscleName(id) }}</button></div></div>
          <div v-if="target.secondary.length" class="muscle-targets"><h4>辅助参与／稳定</h4><div class="muscle-chips"><button v-for="id in target.secondary" :key="id" :aria-pressed="selected === id" class="muscle-secondary" @click="choose(id)">{{ muscleName(id) }}</button></div></div>
          <p v-if="muscleNotes[action.id]" class="muscle-annotation">{{ muscleNotes[action.id] }}</p>
          <p v-if="isWarmup" class="small muted">热身标色表示活动、激活或拉伸区域，不代表主要增肌负荷。</p>
        </template>
        <div v-else class="muscle-atlas-intro"><h4>从一个部位，认识全身。</h4><p class="muted">点击模型或选择下方肌群，查看名称与位置。切到背面，也看看平时看不见的肌肉。</p></div>
        <label class="muscle-select" :for="selectId">{{ action ? '查看其他肌群' : '选择肌群' }}<select :aria-label="action ? '查看其他肌群' : '选择肌群'" :id="selectId" :value="selected" @change="choose($event.target.value)"><option value="">{{ action ? '点选模型或选择肌群' : '全身概览' }}</option><option v-for="m in muscleGroups" :key="m.id" :value="m.id">{{ m.name }}</option></select></label>
        <div v-if="selectedMuscle" class="muscle-selection" aria-live="polite"><h4>{{ selectedMuscle.name }}</h4><p>{{ selectedMuscle.description }}</p><p v-if="action" class="small muted">{{ target.primary.includes(selected) ? '本动作的主要目标／活动区域。' : target.secondary.includes(selected) ? '本动作的辅助参与区域。' : '当前查看的其他肌群，未列入本动作目标。' }}<span> 模型中点选部位以浅绿色提示。</span></p><button class="text-button" @click="choose('')">清除选择 ↩</button></div>
        <label class="muscle-bones"><input v-model="showBones" type="checkbox" />显示骨骼参照</label>
        <p class="muscle-disclaimer">肌群位置示意，非精细医学解剖模型。深层结构与部分相邻肌群以表面区域表示；标色为训练知识补充，不代表肌肉激活强度，实际参与随姿势和动作幅度变化。</p>
      </div>
    </div>
  </section>
</template>
