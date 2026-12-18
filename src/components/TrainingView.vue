<script setup>
import { computed, nextTick, ref, watch } from "vue";
import { days } from "../data";
import { CORE_STAGE } from "../data/coreExtras";
import DayPicker from "./DayPicker.vue";
import ExerciseCard from "./ExerciseCard.vue";
import TrainingActual from "./TrainingActual.vue";
const props = defineProps({ training: Object });
const copyStatus = ref("");
const manualText = ref("");
const manualField = ref(null);
watch([props.training.date, props.training.day], () => {
  copyStatus.value = "";
  manualText.value = "";
}, { flush: "sync" });
async function copyTraining(previous) {
  const text = previous ? props.training.exportPrevious() : props.training.exportToday();
  manualText.value = "";
  if (!text) {
    copyStatus.value = props.training.actuals.unavailable.value
      ? "暂时无法读取训练实录。"
      : previous ? "该训练日还没有往期实录。" : "今天还没有已保存的训练记录。";
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    copyStatus.value = `已复制 ${text.split("\n")[0]}。`;
  } catch {
    copyStatus.value = "浏览器未能自动复制，请手动复制下方文字。";
    manualText.value = text;
    await nextTick();
    manualField.value?.focus();
    manualField.value?.select();
  }
}
const currentDay = computed(() =>
  days.find((d) => d.id === props.training.day.value),
);
const sections = computed(() =>
  [
    { name: "热身激活", en: "WARM UP", stage: "热身" },
    { name: "正式训练", en: "WORKOUT", stage: "正式训练" },
  ].map((s) => ({
    ...s,
    items: props.training.items.value.filter((p) => p.stage === s.stage),
  })),
);
</script>
<template>
  <section>
    <div class="page-intro">
      <div>
        <p class="eyebrow">YOUR DAILY SESSION</p>
        <h1>今天，也要练得漂亮<span>。</span></h1>
        <p class="muted">先质量，再重量。跟着自己的节奏来。</p>
      </div>
      <span class="date-label">{{
        training.date.value.replaceAll("-", " / ")
      }}</span>
    </div>
    <DayPicker
      :model-value="training.day.value"
      @update:model-value="training.selectDay"
    />
    <div class="hero training-hero">
      <button type="button" class="copy-today" @click="copyTraining(false)">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
          <rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
        </svg>
        复制今日训练
      </button>
      <div class="hero-copy">
        <span class="hero-label"
          ><i></i> DAY 0{{ currentDay.id }} / {{ currentDay.en }}</span
        >
        <h2>{{ currentDay.focus }}</h2>
        <p>{{ currentDay.subtitle }}</p>
        <div class="hero-bottom">
          <span>{{
            currentDay.id === 5
              ? "给身体一点恢复的时间"
              : `热身 ${sections[0].items.length} 项　/　正式训练 ${sections[1].items.length} 项`
          }}</span
          ><span class="pill">{{
            training.complete.value ? "✓ 今日已完成" : "按自己的节奏"
          }}</span>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <svg viewBox="0 0 260 200">
          <g
            transform="translate(130 100) rotate(-32)"
            fill="none"
            stroke="currentColor"
            stroke-width="13"
            stroke-linecap="round"
          >
            <path d="M-100 0H100" />
            <path d="M-70-40V40M-48-55V55M48-55V55M70-40V40" />
          </g></svg
        ><span>GET<br />STRONGER.</span>
      </div>
    </div>
    <button type="button" class="copy-previous" @click="copyTraining(true)">
      复制上次训练 · {{ currentDay.name }}
    </button>
    <p role="status" class="copy-status">{{ copyStatus }}</p>
    <textarea v-if="manualText" ref="manualField" class="copy-text" aria-label="训练记录文本" :value="manualText" readonly rows="7"></textarea>
    <template v-if="currentDay.id !== 5"
      ><div class="progress-panel" aria-live="polite">
        <div>
          <strong>{{
            training.complete.value
              ? "今天的坚持，已经算数了。"
              : "每完成一项，离目标更近一步"
          }}</strong
          ><span
            ><b>{{ training.count.value }}</b> /
            {{ training.items.value.length }} 已完成</span
          >
        </div>
        <div
          class="progress-track"
          role="progressbar"
          aria-label="今日训练完成进度"
          :aria-valuenow="training.count.value"
          :aria-valuemax="training.items.value.length"
          aria-valuemin="0"
        >
          <i
            :style="{
              width: `${(training.count.value / training.items.value.length) * 100}%`,
            }"
          ></i>
        </div>
        <p>在动作下方保存实录，完成后可另外点右侧打勾。</p>
      </div>
      <div v-for="s in sections" :key="s.stage" class="training-section">
        <div class="section-heading">
          <h3>
            <span :class="{ orange: s.stage === '热身' }">{{
              s.stage === "热身" ? "↗" : "↗"
            }}</span
            >{{ s.name }} <small>{{ s.en }}</small>
          </h3>
          <span>{{ s.items.length }} 项动作</span>
        </div>
        <div class="exercise-list">
          <ExerciseCard
            v-for="item in s.items"
            :key="`${training.date.value}-${currentDay.id}-${item.id}`"
            :item="item"
            :done="!!training.record.value.done[item.id]"
            :replacement="training.record.value.replacements[item.id]"
            @toggle="training.toggle(item.id)"
            @replace="training.replace(item, $event)"
          >
            <template #actual="{ action }">
              <TrainingActual
                :key="action.id"
                :action-name="action.name"
                :default-unit="/秒/.test(item.dose) ? 'seconds' : 'reps'"
                :current="training.actuals.today(item.id, action.id)"
                :history="training.actuals.history.value[item.id + '/' + action.id]"
                :save="(value) => training.saveActual(item, action.id, value)"
              />
            </template>
          </ExerciseCard>
        </div>
      </div>
    </template>
    <section v-else class="recovery">
      <span class="recovery-icon">☀</span>
      <h3>今天，让身体充充电。</h3>
      <p>核心与腹肌训练 · 低强度有氧散步 · 筋膜滚压</p>
      <p class="muted">
        原文未提供具体动作、组次和时长，根据自己的状态安排恢复。
      </p>
      <button
        class="primary"
        :aria-pressed="!!training.record.value.recovery"
        @click="training.recover"
      >
        {{
          training.record.value.recovery
            ? "✓ 已完成今日恢复 · 点击取消"
            : "完成今日恢复 ✓"
        }}
      </button>
    </section>
    <section class="training-section" aria-labelledby="core-heading">
      <div class="section-heading">
        <h3 id="core-heading"><span aria-hidden="true">↗</span>{{ CORE_STAGE }} <small>CORE</small></h3>
        <span>选做</span>
      </div>
      <p class="muted core-help">练了哪项就记哪项，不影响主训练进度。保存后会一起复制。</p>
      <div class="exercise-list">
        <article v-for="item in training.coreItems.value" :key="training.date.value + '/' + currentDay.id + '/' + item.id" class="exercise-card">
          <h4 class="core-name">{{ item.name }}</h4>
          <TrainingActual
            :action-name="item.name"
            :current="training.actuals.today(item.id, item.actionId)"
            :history="training.actuals.history.value[item.id + '/' + item.actionId]"
            :save="(value) => training.saveCoreActual(item.id, value)"
          />
        </article>
      </div>
    </section>
    <div class="end-note">
      <span>✦</span>
      <p>不用每次都突破自己，<br />愿意开始，就已经很好。</p>
    </div>
  </section>
</template>

<style scoped>
.core-help { margin: 0 0 .75rem; font-size: .85rem; }
.core-name { margin: 0; padding: .7rem .9rem; font-size: 1rem; }
.copy-today {
  position: absolute;
  z-index: 2;
  inset-block-start: 16px;
  inset-inline-end: 16px;
}
.copy-previous { margin-top: .65rem; }
.copy-today, .copy-previous {
  display: inline-flex;
  align-items: center;
  gap: .4rem;
  min-height: 40px;
  padding: .35rem .7rem;
  border: 1px solid #a3bf77;
  border-radius: .55rem;
  background: #25341d;
  color: #eaf7d3;
  font: inherit;
  font-size: .85rem;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
}
.copy-today:hover, .copy-previous:hover { background: #3a4b27; }
.copy-today:focus-visible { outline: 2px solid #d6fa83; outline-offset: 3px; }
.copy-status { margin: .5rem .2rem; color: inherit; font-size: .85rem; }
.copy-status:empty { margin: 0; }
.copy-text {
  width: 100%;
  resize: vertical;
  padding: .6rem;
  border: 1px solid #83966b;
  border-radius: .5rem;
  background: #20271c;
  color: #f0f5e9;
  font: inherit;
}
@media (max-width: 520px) {
  .training-hero .hero-copy { padding-block-start: 60px; }
  .copy-today { inset-block-start: 10px; inset-inline-end: 10px; }
}
</style>
