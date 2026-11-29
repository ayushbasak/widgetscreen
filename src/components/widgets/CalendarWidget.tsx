import React, { useState } from 'react'
import { Calendar as CalendarIcon, CheckSquare, Square, Trash2, Plus, ChevronLeft, ChevronRight } from 'lucide-react'
import { WidgetConfig } from '../../types/widget'
import { useLocalStorage } from '../../hooks/useLocalStorage'

interface TaskItem {
  id: string
  text: string
  completed: boolean
  createdAt: number
}

interface CalendarWidgetProps {
  config: WidgetConfig
}

export const CalendarWidget: React.FC<CalendarWidgetProps> = () => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date())
  const [tasks, setTasks] = useLocalStorage<TaskItem[]>('widgetscreen_agenda_tasks', [
    { id: '1', text: 'Market opening check (9:30 AM EST)', completed: false, createdAt: Date.now() },
    { id: '2', text: 'Review portfolio rebalance', completed: true, createdAt: Date.now() - 3600000 },
  ])
  const [newTaskInput, setNewTaskInput] = useState('')

  const today = new Date()
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const monthName = currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  // Days in month calculation
  const firstDayIndex = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()

  const days: { day: number; isCurrentMonth: boolean; isToday: boolean }[] = []

  // Prev month padding
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    days.push({ day: daysInPrevMonth - i, isCurrentMonth: false, isToday: false })
  }
  // Current month
  for (let i = 1; i <= daysInMonth; i++) {
    const isToday =
      today.getDate() === i &&
      today.getMonth() === month &&
      today.getFullYear() === year
    days.push({ day: i, isCurrentMonth: true, isToday })
  }
  // Next month padding to fill rows
  const remaining = (7 - (days.length % 7)) % 7
  for (let i = 1; i <= remaining; i++) {
    days.push({ day: i, isCurrentMonth: false, isToday: false })
  }

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }
  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
  }
  const handleToday = () => {
    setCurrentDate(new Date())
  }

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTaskInput.trim()) return
    const newTask: TaskItem = {
      id: Date.now().toString(),
      text: newTaskInput.trim(),
      completed: false,
      createdAt: Date.now(),
    }
    setTasks([newTask, ...tasks])
    setNewTaskInput('')
  }

  const toggleTask = (id: string) => {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)))
  }

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((t) => t.id !== id))
  }

  return (
    <div className="flex flex-col h-full w-full select-none p-1">
      {/* Calendar Header */}
      <div className="flex items-center justify-between pb-2 border-b border-neutral-800/60 text-xs">
        <div className="flex items-center gap-1.5 font-mono text-neutral-300 font-semibold">
          <CalendarIcon className="w-3.5 h-3.5 text-blue-400" />
          <span>{monthName}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleToday}
            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white"
          >
            Today
          </button>
          <button
            onClick={handlePrevMonth}
            className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleNextMonth}
            className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="py-2">
        <div className="grid grid-cols-7 gap-1 text-center font-mono text-[10px] text-neutral-500 mb-1">
          <span>Su</span>
          <span>Mo</span>
          <span>Tu</span>
          <span>We</span>
          <span>Th</span>
          <span>Fr</span>
          <span>Sa</span>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center font-mono text-xs">
          {days.map((d, idx) => (
            <div
              key={idx}
              className={`py-1 rounded flex items-center justify-center transition-all ${
                d.isToday
                  ? 'bg-blue-600 text-white font-bold shadow-glow-blue'
                  : d.isCurrentMonth
                  ? 'text-neutral-300 hover:bg-neutral-800/60'
                  : 'text-neutral-600'
              }`}
            >
              {d.day}
            </div>
          ))}
        </div>
      </div>

      {/* Quick Agenda Section */}
      <div className="flex-1 flex flex-col justify-between pt-2 border-t border-neutral-800/60 mt-1 min-h-[140px]">
        <div className="flex items-center justify-between text-xs text-neutral-400 font-mono mb-2">
          <span>AGENDA & TASKS</span>
          <span className="text-[10px] text-neutral-500">
            {tasks.filter((t) => t.completed).length}/{tasks.length} done
          </span>
        </div>

        {/* Task List */}
        <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[120px] pr-1">
          {tasks.length === 0 ? (
            <div className="text-center text-xs text-neutral-600 py-3 font-mono">No tasks scheduled</div>
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className="group flex items-center justify-between p-1.5 rounded bg-neutral-900/60 border border-neutral-800/80 hover:border-neutral-700/60 text-xs"
              >
                <button
                  onClick={() => toggleTask(task.id)}
                  className="flex items-center gap-2 text-left flex-1 truncate"
                >
                  {task.completed ? (
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-neutral-500 shrink-0 group-hover:text-neutral-300" />
                  )}
                  <span
                    className={`truncate ${
                      task.completed ? 'line-through text-neutral-500' : 'text-neutral-200'
                    }`}
                  >
                    {task.text}
                  </span>
                </button>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 text-neutral-600 transition-opacity"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* New Task Input */}
        <form onSubmit={handleAddTask} className="flex items-center gap-1.5 mt-2 pt-2 border-t border-neutral-800/40">
          <input
            type="text"
            value={newTaskInput}
            onChange={(e) => setNewTaskInput(e.target.value)}
            placeholder="Add reminder..."
            className="flex-1 bg-neutral-900/80 border border-neutral-800 rounded px-2 py-1 text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-blue-500/60 font-mono"
          />
          <button
            type="submit"
            className="p-1 rounded bg-blue-600/80 hover:bg-blue-600 text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  )
}
