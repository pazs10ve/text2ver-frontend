import React, { useState } from 'react';
import { 
  Box, Button, Container, CssBaseline, Paper, Tab, Tabs, TextField, 
  Typography, Accordion, AccordionSummary, AccordionDetails, 
  Divider, IconButton, Tooltip, CircularProgress
} from '@mui/material';
import { 
  Code, History, Schema, ShowChart, Timer, ExpandMore,
  ContentCopy, Download, Visibility, VisibilityOff, 
  Refresh 
} from '@mui/icons-material';
import axios from 'axios';
import SyntaxHighlighter from 'react-syntax-highlighter';
import { atomOneDark } from 'react-syntax-highlighter/dist/esm/styles/hljs';

const CustomPaper = ({ children, title }) => (
  <Paper elevation={3} sx={{ 
    p: 3, 
    mb: 3,
    borderLeft: '4px solid #1976d2',
    borderRadius: '8px'
  }}>
    <Typography variant="h6" gutterBottom sx={{ 
      color: '#1976d2',
      display: 'flex',
      alignItems: 'center',
      gap: 1
    }}>
      {title}
    </Typography>
    {children}
  </Paper>
);

const CustomButton = ({ children, ...props }) => (
  <Button
    variant="contained"
    sx={{
      background: 'linear-gradient(45deg, #1976d2 30%, #21CBF3 90%)',
      color: 'white',
      fontWeight: 'bold',
      boxShadow: '0 3px 5px 2px rgba(33, 203, 243, .3)',
      '&:hover': {
        boxShadow: '0 3px 5px 2px rgba(33, 203, 243, .4)'
      }
    }}
    {...props}
  >
    {children}
  </Button>
);

function App() {
  const [prompt, setPrompt] = useState('Generate Verilog code for a 2-input AND gate.');
  const [verilogCode, setVerilogCode] = useState('');
  const [testbenchCode, setTestbenchCode] = useState('');
  const [activeTab, setActiveTab] = useState(0);
  const [history, setHistory] = useState([]);
  const [schematic, setSchematic] = useState('');
  const [graph, setGraph] = useState('');
  const [timeBehavior, setTimeBehavior] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showTestbench, setShowTestbench] = useState(false);
  const [simulationLoading, setSimulationLoading] = useState(false);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleSubmit = async () => {
    if (!prompt.trim()) return;
    
    setIsLoading(true);
    try {
      // Generate Verilog code
      const response = await axios.post('/generate', { prompt });
      const generatedCode = response.data.verilog_code;
      setVerilogCode(generatedCode);
      
      // Generate testbench
      const tbResponse = await axios.post('/testbench', {
        verilog_file: response.data.file_path
      });
      setTestbenchCode(tbResponse.data.testbench_code);
      
      // Add to history (initial add without simulation)
      const historyItem = {
        prompt,
        code: generatedCode,
        testbench: tbResponse.data.testbench_code,
        timestamp: new Date().toLocaleString(),
        timeBehavior: null
      };
      setHistory(prev => [historyItem, ...prev]);

      // Generate schematic visualization
      try {
        const schematicResponse = await axios.post('/visualize', {
          verilog_file: response.data.file_path,
          output_svg: 'schematic.svg'
        }, { responseType: 'blob' });
        
        const schematicUrl = URL.createObjectURL(schematicResponse.data);
        setSchematic(schematicUrl);
      } catch (e) {
        console.error("Error generating schematic:", e);
      }
      
    } catch (error) {
      console.error("Error generating Verilog code:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const runSimulation = async () => {
    if (!verilogCode || !testbenchCode) return;
    
    setSimulationLoading(true);
    try {
      // In a real app, you would need to save the files first
      // For this example, we'll assume the backend handles file paths
      const simResponse = await axios.post('/simulate', {
        verilog_code: verilogCode,
        testbench_code: testbenchCode
      });
      
      if (simResponse.data.analysis_image) {
        const timeBehaviorUrl = `data:image/png;base64,${simResponse.data.analysis_image}`;
        setTimeBehavior(timeBehaviorUrl);
        
        // Update history with the simulation result
        setHistory(prev => {
          const newHistory = [...prev];
          if (newHistory.length > 0) {
            newHistory[0] = {
              ...newHistory[0],
              timeBehavior: timeBehaviorUrl
            };
          }
          return newHistory;
        });
      }
    } catch (error) {
      console.error("Error during simulation:", error);
    } finally {
      setSimulationLoading(false);
    }
  };

  const handleHistorySelect = (item) => {
    setPrompt(item.prompt);
    setVerilogCode(item.code);
    setTestbenchCode(item.testbench);
    setTimeBehavior(item.timeBehavior || null);
    setActiveTab(0); // Switch to code view
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  const downloadCode = (code, filename) => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <CssBaseline />
      <Box sx={{ 
        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        p: 4,
        borderRadius: '12px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
      }}>
        <Typography variant="h3" component="h1" gutterBottom align="center" sx={{ 
          fontWeight: 'bold',
          background: 'linear-gradient(45deg, #1976d2 30%, #21CBF3 90%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          mb: 3
        }}>
          SYNTAX SILICON
        </Typography>
        
        {/* Prompt Input */}
        <CustomPaper title="Prompt Input">
          <TextField
            fullWidth
            multiline
            rows={4}
            variant="outlined"
            placeholder="Enter your prompt here..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            sx={{ mb: 2 }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <CustomButton onClick={handleSubmit} disabled={isLoading}>
              {isLoading ? <CircularProgress size={24} color="inherit" /> : 'SUBMIT'}
            </CustomButton>
            <Tooltip title="View History">
              <IconButton 
                color="primary" 
                onClick={() => setActiveTab(4)}
                sx={{ bgcolor: 'rgba(25, 118, 210, 0.1)' }}
              >
                <History />
              </IconButton>
            </Tooltip>
          </Box>
        </CustomPaper>
        
        {/* Results Section */}
        <CustomPaper title="Verilog Code Output">
          <Tabs 
            value={activeTab} 
            onChange={handleTabChange} 
            aria-label="results tabs"
            sx={{
              '& .MuiTabs-indicator': {
                backgroundColor: '#1976d2',
                height: 3
              }
            }}
          >
            <Tab icon={<Code />} label="VERILOG CODE" />
            <Tab icon={<Schema />} label="SCHEMATIC" />
            <Tab icon={<ShowChart />} label="GRAPH" />
            <Tab icon={<Timer />} label="TIME BEHAVIOR" />
            <Tab icon={<History />} label="HISTORY" />
          </Tabs>
          
          <Divider sx={{ my: 2 }} />
          
          <Box sx={{ pt: 2 }}>
            {activeTab === 0 && (
              <Box>
                {verilogCode ? (
                  <Box sx={{ position: 'relative' }}>
                    <Box sx={{ 
                      position: 'absolute', 
                      right: 0, 
                      top: 0, 
                      zIndex: 1,
                      display: 'flex',
                      gap: 1
                    }}>
                      <Tooltip title="Copy Code">
                        <IconButton onClick={() => copyToClipboard(verilogCode)} size="small">
                          <ContentCopy fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Download Code">
                        <IconButton 
                          onClick={() => downloadCode(verilogCode, 'design.v')} 
                          size="small"
                        >
                          <Download fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                    <SyntaxHighlighter 
                      language="verilog" 
                      style={atomOneDark}
                      customStyle={{ borderRadius: '8px', padding: '20px' }}
                    >
                      {verilogCode}
                    </SyntaxHighlighter>
                    
                    {/* Testbench Toggle */}
                    <Accordion 
                      expanded={showTestbench} 
                      onChange={() => setShowTestbench(!showTestbench)}
                      sx={{ mt: 2, boxShadow: 'none', border: '1px solid #ddd' }}
                    >
                      <AccordionSummary expandIcon={<ExpandMore />}>
                        <Typography sx={{ fontWeight: 'bold' }}>
                          Testbench Code {showTestbench ? <VisibilityOff sx={{ ml: 1 }} /> : <Visibility sx={{ ml: 1 }} />}
                        </Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        {testbenchCode ? (
                          <Box sx={{ position: 'relative' }}>
                            <Box sx={{ 
                              position: 'absolute', 
                              right: 0, 
                              top: 0, 
                              zIndex: 1,
                              display: 'flex',
                              gap: 1
                            }}>
                              <Tooltip title="Copy Code">
                                <IconButton onClick={() => copyToClipboard(testbenchCode)} size="small">
                                  <ContentCopy fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Download Code">
                                <IconButton 
                                  onClick={() => downloadCode(testbenchCode, 'testbench.v')} 
                                  size="small"
                                >
                                  <Download fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Box>
                            <SyntaxHighlighter 
                              language="verilog" 
                              style={atomOneDark}
                              customStyle={{ borderRadius: '8px', padding: '20px' }}
                            >
                              {testbenchCode}
                            </SyntaxHighlighter>
                          </Box>
                        ) : (
                          <Typography color="text.secondary">
                            No testbench generated yet
                          </Typography>
                        )}
                      </AccordionDetails>
                    </Accordion>
                  </Box>
                ) : (
                  <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                    {isLoading ? 'Generating Verilog code...' : 'No Verilog code generated yet'}
                  </Typography>
                )}
              </Box>
            )}
            
            {activeTab === 1 && (
              <Box>
                {schematic ? (
                  <Box sx={{ 
                    textAlign: 'center',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    p: 2,
                    bgcolor: 'white'
                  }}>
                    <img 
                      src={schematic} 
                      alt="Schematic" 
                      style={{ maxWidth: '100%', height: 'auto' }} 
                    />
                    <Box sx={{ mt: 2 }}>
                      <Button 
                        variant="outlined" 
                        startIcon={<Download />}
                        onClick={() => {
                          const link = document.createElement('a');
                          link.href = schematic;
                          link.download = 'schematic.svg';
                          link.click();
                        }}
                      >
                        Download Schematic
                      </Button>
                    </Box>
                  </Box>
                ) : (
                  <Box sx={{ 
                    textAlign: 'center',
                    p: 4,
                    border: '1px dashed #ddd',
                    borderRadius: '8px'
                  }}>
                    <Typography variant="h6" color="text.secondary">
                      {isLoading ? 'Generating schematic...' : 'No schematic available'}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}
            
            {activeTab === 2 && (
              <Box sx={{ 
                textAlign: 'center',
                p: 4,
                border: '1px dashed #ddd',
                borderRadius: '8px'
              }}>
                <Typography variant="h6" color="text.secondary">
                  Graph visualization will appear here
                </Typography>
              </Box>
            )}

          {activeTab === 3 && (
            <Box sx={{ 
              textAlign: 'center',
              border: '1px solid #ddd',
              borderRadius: '8px',
              p: 2,
              bgcolor: 'white'
            }}>
              <Typography variant="h6" gutterBottom>
                Time Behavior Analysis
              </Typography>
              
              {/* Image display with error handling */}
              <Box sx={{
                minHeight: '300px',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                bgcolor: '#f5f5f5',
                borderRadius: '4px',
                mb: 2
              }}>
                <img 
                  src="/images/analysis.png" 
                  alt="Waveform Analysis" 
                  style={{ 
                    maxWidth: '100%', 
                    maxHeight: '500px',
                    objectFit: 'contain'
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = `
                      <Typography color="textSecondary">
                        Image not available. Run simulation to generate analysis.
                      </Typography>
                    `;
                  }}
                />
              </Box>

              {/* Download button */}
              <Button 
                variant="contained"
                color="primary"
                startIcon={<Download />}
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = '/images/analysis.png';
                  link.download = 'time_behavior_analysis.png';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                sx={{ mt: 1 }}
              >
                Download Analysis
              </Button>

              {/* Refresh button */}
              <Button 
                variant="outlined"
                color="secondary"
                startIcon={<Refresh />}
                onClick={() => {
                  // Force refresh the image to get latest version
                  const img = document.querySelector('img[alt="Waveform Analysis"]');
                  if (img) {
                    img.src = `/images/analysis.png?t=${new Date().getTime()}`;
                  }
                }}
                sx={{ mt: 1, ml: 2 }}
              >
                Refresh
              </Button>
            </Box>
          )}
                      
            
            
            {activeTab === 4 && (
              <Box>
                <Typography variant="h6" gutterBottom>
                  Generation History
                </Typography>
                {history.length > 0 ? (
                  <Box sx={{ maxHeight: '400px', overflow: 'auto' }}>
                    {history.map((item, index) => (
                      <Paper 
                        key={index} 
                        elevation={1} 
                        sx={{ 
                          p: 2, 
                          mb: 1, 
                          cursor: 'pointer',
                          '&:hover': {
                            borderLeft: '4px solid #1976d2'
                          }
                        }} 
                        onClick={() => handleHistorySelect(item)}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="subtitle2" color="primary">
                            {item.timestamp}
                          </Typography>
                          <Tooltip title="Load this version">
                            <IconButton size="small">
                              <Download fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                        <Typography noWrap sx={{ fontStyle: 'italic' }}>
                          "{item.prompt}"
                        </Typography>
                        {item.timeBehavior && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                            <Timer fontSize="inherit" sx={{ mr: 0.5 }} />
                            Includes simulation results
                          </Typography>
                        )}
                      </Paper>
                    ))}
                  </Box>
                ) : (
                  <Typography color="text.secondary">
                    No history yet. Your generated code will appear here.
                  </Typography>
                )}
              </Box>
            )}
          </Box>
        </CustomPaper>
      </Box>
    </Container>
  );
}

export default App;
