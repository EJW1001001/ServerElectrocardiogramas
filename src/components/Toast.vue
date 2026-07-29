<template>
  <Transition name="toast">
    <div
      v-if="show"
      class="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl border backdrop-blur-md transition-all duration-300"
      :class="{
        'bg-emerald-950/80 border-emerald-500/30 text-emerald-200': type === 'success',
        'bg-rose-950/80 border-rose-500/30 text-rose-200': type === 'error',
        'bg-indigo-950/80 border-indigo-500/30 text-indigo-200': type === 'info'
      }"
    >
      <!-- Icon -->
      <span class="text-xl">
        <svg v-if="type === 'success'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
        </svg>
        <svg v-else-if="type === 'error'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </span>
      
      <!-- Message -->
      <span class="text-sm font-medium pr-1">{{ message }}</span>

      <!-- Close Button -->
      <button @click="show = false" class="hover:opacity-75 transition-opacity pl-2">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  </Transition>
</template>

<script>
import { ref } from 'vue';

const show = ref(false);
const message = ref('');
const type = ref('success');

let toastTimeout = null;

export function showToast(msg, toastType = 'success') {
  message.value = msg;
  type.value = toastType;
  show.value = true;
  
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    show.value = false;
  }, 4000);
}

export default {
  name: 'Toast',
  setup() {
    return {
      show,
      message,
      type
    };
  }
};
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.toast-enter-from {
  opacity: 0;
  transform: translateY(20px) scale(0.95);
}

.toast-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.95);
}
</style>
