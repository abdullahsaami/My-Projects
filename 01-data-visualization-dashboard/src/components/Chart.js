class Chart {
  constructor(type, title, data) {
    this.type = type;
    this.title = title;
    this.data = data;
  }

  render() {
    return { type: this.type, title: this.title, points: this.data.length };
  }
}

module.exports = Chart;
