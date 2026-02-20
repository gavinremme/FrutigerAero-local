import './ModelSelector.css'

function ModelSelector({ models, selectedModel, onChange }) {
  return (
    <div className="model-selector">
      <label className="model-label">Model:</label>
      <select
        className="model-dropdown"
        value={selectedModel}
        onChange={(e) => onChange(e.target.value)}
      >
        {models.length === 0 && (
          <option value="">No models found</option>
        )}
        {models.map(model => (
          <option key={model.name} value={model.name}>
            {model.name}
          </option>
        ))}
      </select>
    </div>
  )
}

export default ModelSelector
