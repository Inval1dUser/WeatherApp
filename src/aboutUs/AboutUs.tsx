import type { CSSProperties } from "react";
import type { } from "@mui/material/themeCssVarsAugmentation";
import { Avatar, Box, Container, Grid, Link, List, ListItem, ListItemButton } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import Navbar from "../components/Navbar";
import theme from "../providers/theme";
import "./AboutUs.css";

import reactIcon from "./icons/reactLogo.png";
import typescriptIcon from "./icons/TSlogo.png";
import viteIcon from "./icons/vite.png";
import materialUiIcon from "./icons/materialUI.png";
import reactRouterIcon from "./icons/reactRouter.png";
import expressIcon from "./icons/expressJS.png";
import postgresIcon from "./icons/postgres.png";
import mapboxIcon from "./icons/mapboxGL.png";
import openMeteoIcon from "./icons/open-meteo.png";

const techStack = [
  { val_: "React 19 + TypeScript", icons: [reactIcon, typescriptIcon] },
  { val_: "Vite", icons: [viteIcon] },
  { val_: "Material UI", icons: [materialUiIcon] },
  { val_: "React Router", icons: [reactRouterIcon] },
  { val_: "Express + PostgreSQL", icons: [expressIcon, postgresIcon] },
  { val_: "Mapbox GL + Open-Meteo", icons: [mapboxIcon, openMeteoIcon] },
];

const memberList = [
  { name: "Beck Chandler", url: "https://github.com/Inval1dUser" },
  { name: "Harley Guan", url: "https://github.com/SpringWind-EC" },
  { name: "Samir Samara", url: "https://github.com/LetMeGetAByte" },
  { name: "Austin Butcher", url: "https://github.com/austin308" },
];

const textUnderline: CSSProperties = {
  textDecorationLine: 'underline',
  textDecorationStyle: 'solid',
  textDecorationColor: '#a0979aff',
  textDecorationThickness: '.075em',
};

export default function AboutUs() {
  return (
    <div>
      <Navbar />
      <Container
        sx={{
          display: 'flex',
          flexDirection: 'column',
          width: '87.5%',
          maxWidth: '1600px',
          marginInline: 'auto',
          padding: '2.25em',
          marginTop: '1.5em',
          background: 'color-mix(in srgb, var(--bg), white 2%)', // slightly lighter than the page
          border: '12px solid var(--bg)', // current page color shows as the border
          borderRadius: '5em',

          '@media (max-width: 1068px)': {
            width: '92%',
            padding: '24px',
          },

          '@media (max-width: 734px)': {
            width: '96%',
            padding: '1rem',
            gridTemplateColumns: '1fr',
            gap: '16px',
          },
        }}>
        <div style={{
          maxWidth: '100em',
          margin: '3 auto',
        }}>
          <div style={{
            textAnchor: 'middle',
            textAlign: 'center',
            textAlignLast: 'center',
          }}>
            <h1 className="about-heading-font" style={{
              fontSize: 'clamp(4rem, 6vw, 3rem)',
              margin: '.40em',
              marginTop: '.25em',
              fontWeight: 'bold',
              color: 'var(--text)',
            }}>
              About Us
              <hr className="about-underline"></hr>
            </h1>

          </div>
          <div style={{
            fontSize: '18px',
            lineHeight: '1.6',
            marginTop: '.5em',
            textAlign: 'justify',
            // Shrink to the width of the two cards so the text shares their outer edges
            width: 'fit-content',
            maxWidth: '100%',
            marginInline: 'auto',
            alignContent: 'center',
          }}>
            <article className="about-body" style={{
              display: 'block',
              overflow: 'auto',
              fontFamily: 'inter, sans-serif',
              lineHeight: '1.6',
              textAlign: 'center',
              overlay: 'auto',
              flexDirection: 'initial',
              paddingInline: '2.5em',
              // Take the wrapper's width without widening it
              width: 0,
              minWidth: '100%',
            }}>
              <p style={{ fontWeight: 'bold' }}>
                Welcome to the Weather Tracker, a simple way to check the weather
                wherever you are headed.
              </p>
              <p>
                Search for any location and see live results as you type, explore
                conditions on the map, and create an account to keep your preferences
                with you. Choose "Remember me" and we will keep you signed in on your
                device.
              </p>
            </article>
            <div style={{
              display: 'flex',
              flexDirection: 'row',
              justifyContent: 'space-between',
              gap: '3em',
              marginTop: '1.5em',
              marginBlock: '1.5em',
              alignContent: 'center',
            }}>
              <Container className="grid-container">
                <Box className="about-card">
                  <h2 className="about-card-title about-heading-font">
                    Project Tooling & Tech Stack
                  </h2>
                  <List disablePadding>
                    {techStack.map(({ val_, icons }) => (
                      <ListItem
                        key={val_}
                        disablePadding
                        className="about-row about-row-spaced"
                      >

                        <span className="about-row-label">{val_}</span>
                        <span style={{ display: 'flex', gap: '0.5em' }}>
                          {icons.map((icon) => (
                            <img key={icon} src={icon} alt="" className="about-icon about-logo" />
                          ))}
                        </span>
                      </ListItem>
                    ))}
                  </List>
                </Box>
                <Box className="about-card">
                  <h2 className="about-card-title about-heading-font">
                    Project Members
                  </h2>
                  <List disablePadding>
                    {memberList.map(({ name, url }) => (
                      <ListItem key={name} disablePadding className="about-row">
                        <ListItemButton component="a" href={url} target="_blank" rel="noreferrer" className="about-row-spaced">

                          <span className="about-row-label">{name}</span>
                          {/* Same 42px slot as the tech stack logos, so rows in both cards match */}
                          <span className="about-icon about-icon-centered">
                            <OpenInNewIcon fontSize="small" />
                          </span>
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                </Box>
              </Container>
            </div>
            <div style={{ widows: '85%', marginInline: '1rem' }}>
              <article style={{ display: 'flex', paddingInline: '1.5rem' }}>
                <p className="about-heading-font" style={{ fontWeight: 'bold', textAlign: 'center' }}>
                  Weather Tracker is a student project built with React and TypeScript
                  for the Winter 2026 Project 2 course.
                </p>
              </article>
              <p disablePadding  style={{ textAlign: 'center'}}>
                <Link href="https://github.com/Inval1dUser/WeatherApp" target="_blank" rel="noreferrer">
                  View the project on GitHub
                </Link>
            </p>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
};
