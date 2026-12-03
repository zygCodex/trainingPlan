<script setup>
import { computed, ref, watch } from "vue";
import { formatActual } from "../utils/trainingActuals";

const props = defineProps({
  current: Object,
  history: { type: Array, default: () => [] },
  actionName: String,
  defaultUnit: String,
  save: Function,
});
const weight = ref("");
const sets = ref("");
const amount = ref("");
const unit = ref("reps");
const status = ref("");
const failed = ref(false);
const latest = computed(() => props.history[0]);
watch(() => props.current, (record) => {
  weight.value = record?.weight ?? "";
  sets.value = record?.sets ?? "";
  amount.value = record?.amount ?? "";
  unit.value = record?.unit ?? props.defaultUnit ?? "reps";
}, { immediate: true });

function submit() {
  const ok = props.save({
    weight: weight.value === "" ? null : Number(weight.value),
    sets: Number(sets.value),
    amount: Number(amount.value),
    unit: unit.value,
  });
  failed.value = !ok;
  status.value = ok ? "已保存" : "没能保存。请检查日期和浏览器存储权限。";
}
</script>

<template>
  <section class="actual" :aria-label="`${actionName}训练实录`">
    <p v-if="latest" class="previous"><strong>上次</strong> <time :datetime="latest.date">{{ latest.date }}</time> <span>{{ formatActual(latest) }}</span></p>
    <p v-else class="previous">此训练日暂无这个动作的历史实录</p>
    <form class="actual-form" @submit.prevent="submit" @input="status = ''" @change="status = ''">
      <label><span>重量 (kg)</span><input v-model="weight" type="number" min="0" step="any" inputmode="decimal" placeholder="可留空" /></label>
      <label><span>组数</span><input v-model="sets" type="number" min="1" step="1" inputmode="numeric" required /></label>
      <label>
        <select v-model="unit" aria-label="每组计量单位"><option value="reps">每组次数</option><option value="seconds">每组秒数</option></select>
        <input v-model="amount" type="number" min="1" step="1" inputmode="numeric" :aria-label="unit === 'seconds' ? '每组秒数' : '每组次数'" required />
      </label>
      <button type="submit" class="actual-save">{{ current ? "更新" : "保存" }}</button>
    </form>
    <p v-if="status" class="actual-status" :role="failed ? 'alert' : 'status'">{{ status }}</p>
    <details v-if="history.length > 1">
      <summary>更早的记录 ({{ history.length - 1 }})</summary>
      <ul><li v-for="entry in history.slice(1)" :key="entry.date"><time :datetime="entry.date">{{ entry.date }}</time> {{ formatActual(entry) }}</li></ul>
    </details>
  </section>
</template>

<style scoped>
.actual { padding: .7rem .9rem .8rem; border-top: 1px solid #80808033; }
.previous, .actual-status { margin: 0 0 .45rem; font-size: .83rem; }
.previous time, .actual li time { margin-inline: .25rem .4rem; font-variant-numeric: tabular-nums; }
.previous span { display: inline-block; font-weight: 600; }
.actual-form { display: grid; grid-template-columns: repeat(3, minmax(0, 7rem)) auto; align-items: end; justify-content: start; gap: .4rem; }
.actual-form label { display: grid; min-width: 0; gap: .25rem; font-size: .75rem; }
.actual-form input, .actual-form select, .actual-save { color: inherit; font: inherit; border: 1px solid #80808070; border-radius: .45rem; background: transparent; }
.actual-form input { width: 100%; min-width: 0; height: 2.4rem; padding: 0 .4rem; font-size: 1rem; }
.actual-form select { width: 100%; min-width: 0; padding: 0 .1rem; }
.actual-form option { color: #151515; background: #fff; }
.actual-save { min-height: 2.4rem; padding: 0 .65rem; font-size: .85rem; font-weight: 650; white-space: nowrap; cursor: pointer; }
.actual-status { margin: .4rem 0 0; }
.actual details { margin-top: .4rem; font-size: .83rem; }
.actual summary { cursor: pointer; }
.actual ul { margin: .35rem 0 0; padding-inline-start: 1.3rem; }
</style>
